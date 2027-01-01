import { reset, runDurableObjectAlarm } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";

import { PRESETS, Trade } from "@rookmarch/shared/combat/loadouts";
import {
  playersAnswer,
  RoomAvailability,
  roomAvailabilityAnswer,
  roomStatistics,
  roomTicket,
} from "@rookmarch/shared/lobby";
import { MapId } from "@rookmarch/shared/maps/game-map";
import { Hour } from "@rookmarch/shared/maps/hour";
import { encodeHello, encodeOrder, encodePing } from "@rookmarch/shared/protocol/client-message";
import { OrderType, type RoomOrder } from "@rookmarch/shared/protocol/room-messages";
import {
  decodeServerMessage,
  type RosterEntry,
  type ServerMessage,
  ServerMessageType,
} from "@rookmarch/shared/protocol/server-message";
import { USUAL_LENGTH } from "@rookmarch/shared/room-plan";
import { MAX_PLAYERS, Mode } from "@rookmarch/shared/rules";
import { afterEach, describe, expect, it, vi } from "vitest";

import { roomStub } from "../src/cloudflare/stubs.ts";

const ORIGIN = "https://rookmarch.test";
/** A room full of bots takes seconds for its first ticks on a busy computer. */
const PATIENCE = { timeout: 50_000 };

class TestPlayer {
  readonly received: ServerMessage[] = [];
  readonly #socket: WebSocket;

  constructor(socket: WebSocket) {
    this.#socket = socket;
    socket.binaryType = "arraybuffer";
    socket.accept();
    socket.addEventListener("message", ({ data }) => {
      if (data instanceof ArrayBuffer) {
        this.received.push(decodeServerMessage(new Uint8Array(data)));
      }
    });
  }

  static async join(code: string, name: string): Promise<TestPlayer> {
    const player = await TestPlayer.connect(code);
    player.#socket.send(encodeHello(name, PRESETS[Trade.rifleman]));
    await vi.waitUntil(() => player.received.some(({ type }) => type === ServerMessageType.plan), PATIENCE);
    return player;
  }

  static async connect(code: string): Promise<TestPlayer> {
    const response = await exports.default.fetch(`${ORIGIN}/api/rooms/${code}/socket`, {
      headers: { Upgrade: "websocket" },
    });
    if (response.webSocket === null) {
      throw new Error(`No socket for ${code}: ${response.status}`);
    }
    return new TestPlayer(response.webSocket);
  }

  order(order: RoomOrder): void {
    this.#socket.send(encodeOrder(order));
  }

  /** Settles once the match has begun for them. */
  async roster(): Promise<readonly RosterEntry[]> {
    const players = await vi.waitUntil(
      () => this.received.findLast((message) => message.type === ServerMessageType.roster)?.players,
      PATIENCE,
    );
    return players;
  }

  ping(): void {
    this.#socket.send(encodePing(0));
  }

  leave(): void {
    this.#socket.close(1000);
  }
}

async function quickPlay(mode: Mode = Mode.battle): Promise<string> {
  const response = await exports.default.fetch(`${ORIGIN}/api/quick-play`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode }),
  });
  return roomTicket.parse(await response.json()).code;
}

async function openRoom(): Promise<string> {
  const response = await exports.default.fetch(`${ORIGIN}/api/rooms`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode: Mode.battle }),
  });
  return roomTicket.parse(await response.json()).code;
}

async function availability(code: string): Promise<RoomAvailability> {
  const response = await exports.default.fetch(`${ORIGIN}/api/rooms/${code}`);
  return roomAvailabilityAnswer.parse(await response.json()).availability;
}

afterEach(async () => {
  await reset();
});

describe("finding a room", () => {
  it("brings players who arrive together into one room", async () => {
    const codes = await Promise.all([quickPlay(), quickPlay(), quickPlay()]);
    expect(new Set(codes).size).toBe(1);
  });

  it("prefers the room with the most players", async () => {
    await TestPlayer.join(await quickPlay(), "Can");
    const busy = await openRoom();
    const host = await TestPlayer.join(busy, "Ege");
    await TestPlayer.join(busy, "Ada");
    const settings = {
      mode: Mode.battle,
      map: MapId.mortain,
      hour: Hour.day,
      nightAct: 1,
      hasFriendlyFire: false,
      isOpen: true,
      ...USUAL_LENGTH,
    };
    host.order({ order: OrderType.settle, settings });
    host.order({ order: OrderType.start });
    // Nothing is answered while the first room of a map builds it.
    await vi.waitFor(async () => {
      expect(await quickPlay()).toBe(busy);
    }, PATIENCE);
  });

  it("never sends quick play to a room that its host has not opened", async () => {
    const hidden = await openRoom();
    await TestPlayer.join(hidden, "Ege");
    expect(await quickPlay()).not.toBe(hidden);
    expect(await availability(hidden)).toBe(RoomAvailability.open);
  });

  it("keeps those who want a night apart from those who want a battle", async () => {
    const battle = await quickPlay();
    const night = await quickPlay(Mode.night);
    expect(night).not.toBe(battle);
    expect(await quickPlay(Mode.night)).toBe(night);
    const player = await TestPlayer.join(night, "Ege");
    await vi.waitFor(() => {
      expect(player.received.some(({ type }) => type === ServerMessageType.night)).toBe(true);
    }, PATIENCE);
    expect(await player.roster()).toMatchObject([{ name: "Ege" }]);
  });

  it("knows how many people are in all rooms together, but not where", async () => {
    const hidden = await openRoom();
    await TestPlayer.join(hidden, "Ege");
    const friend = await TestPlayer.join(await quickPlay(), "Ada");
    const count = async (): Promise<number> => {
      const response = await exports.default.fetch(`${ORIGIN}/api/players`);
      return playersAnswer.parse(await response.json()).players;
    };
    await vi.waitFor(async () => {
      expect(await count()).toBe(2);
    }, PATIENCE);
    friend.leave();
    await vi.waitFor(async () => {
      expect(await count()).toBe(1);
    }, PATIENCE);
  });

  it("says when a room does not exist", async () => {
    expect(await availability("YYYYY")).toBe(RoomAvailability.missing);
    await expect(TestPlayer.connect("YYYYY")).rejects.toThrow("404");
  });

  it("refuses what is not a room code", async () => {
    expect((await exports.default.fetch(`${ORIGIN}/api/rooms/nope`)).status).toBe(400);
  });
});

describe("inside a room", () => {
  it("runs the match while someone is there", async () => {
    const player = await TestPlayer.join(await quickPlay(), "Ege");
    await vi.waitFor(() => {
      player.ping();
      const pongs = player.received.filter((message) => message.type === ServerMessageType.pong);
      expect(pongs.at(-1)?.tick).toBeGreaterThan(5);
    }, PATIENCE);
  });

  it("tells how well it keeps time", async () => {
    const code = await quickPlay();
    await TestPlayer.join(code, "Ege");
    await vi.waitFor(async () => {
      const response = await exports.default.fetch(`${ORIGIN}/api/rooms/${code}/statistics`);
      const statistics = roomStatistics.parse(await response.json());
      expect(statistics.players).toBe(1);
      expect(statistics.ticks).toBeGreaterThan(10);
    }, PATIENCE);
  });

  it("tells the others when a player leaves", async () => {
    const code = await openRoom();
    const first = await TestPlayer.join(code, "Ege");
    const second = await TestPlayer.join(code, "Ada");
    second.leave();
    await vi.waitFor(() => {
      const plans = first.received.filter(({ type }) => type === ServerMessageType.plan);
      expect(plans.at(-1)).toMatchObject({ members: [{ id: 0, name: "Ege" }] });
    }, PATIENCE);
  });

  it("has bots after quick play", async () => {
    const player = await TestPlayer.join(await quickPlay(), "Ege");
    const roster = await player.roster();
    expect(roster).toHaveLength(MAX_PLAYERS);
    expect(roster.filter(({ isBot }) => !isBot)).toMatchObject([{ name: "Ege" }]);
  });
});

describe("closing a room", () => {
  it("closes once it is empty and quick play forgets it", async () => {
    const code = await quickPlay();
    await runDurableObjectAlarm(roomStub(env, code));
    expect(await availability(code)).toBe(RoomAvailability.missing);
    expect(await quickPlay()).not.toBe(code);
  });

  it("stays open for a connection that has not said hello yet", async () => {
    const code = await quickPlay();
    await TestPlayer.connect(code);
    await runDurableObjectAlarm(roomStub(env, code));
    expect(await availability(code)).toBe(RoomAvailability.open);
  });
});
