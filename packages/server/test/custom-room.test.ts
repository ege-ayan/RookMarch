import { PRESETS, Trade } from "@rookmarch/shared/combat/loadouts";
import { idle } from "@rookmarch/shared/combat/soldier";
import { Fate } from "@rookmarch/shared/last-stand/fate";
import { DUD_PARK } from "@rookmarch/shared/maps/dud-park/dud-park";
import { MapId } from "@rookmarch/shared/maps/game-map";
import { Hour } from "@rookmarch/shared/maps/hour";
import { mapOf } from "@rookmarch/shared/maps/maps";
import { buildStage } from "@rookmarch/shared/maps/stage";
import { encodeCommands, encodeHello, encodeLoadout, encodeOrder } from "@rookmarch/shared/protocol/client-message";
import { CloseCode } from "@rookmarch/shared/protocol/close-code";
import { OrderType, type PlanNews, type RoomOrder } from "@rookmarch/shared/protocol/room-messages";
import {
  decodeServerMessage,
  type RosterEntry,
  type ServerMessage,
  ServerMessageType,
} from "@rookmarch/shared/protocol/server-message";
import { type BotPlan, Difficulty, Side, USUAL_LENGTH } from "@rookmarch/shared/room-plan";
import { FOOTBALL_TEAM_SIZE, MAX_PLAYERS, Mode, STAND_PLAYERS, TEAM_SIZE } from "@rookmarch/shared/rules";
import { Team } from "@rookmarch/shared/team";
import { VILLAGE } from "@rookmarch/shared/testing/village";
import { FREE_ZONE } from "@rookmarch/shared/zones";
import { beforeEach, describe, expect, it } from "vitest";

import { Arena } from "#/match/arena.ts";
import type { Connection } from "#/match/match.ts";
import { Room } from "#/match/room.ts";

const arena = new Arena(buildStage(VILLAGE));
const park = new Arena(buildStage(DUD_PARK));
const settings = {
  mode: Mode.battle,
  map: VILLAGE.id,
  hour: Hour.day,
  hasFriendlyFire: false,
  isOpen: false,
  ...USUAL_LENGTH,
};
const ace: BotPlan = { side: Side.east, trade: Trade.marksman, difficulty: Difficulty.ace };

/** Somebody in the room, who keeps the last word about it. */
class Member implements Connection {
  readonly received: ServerMessage[] = [];
  closedWith: CloseCode | null = null;
  readonly #room: Room;

  constructor(joined: Room, name: string, trade: Trade = Trade.rifleman) {
    this.#room = joined;
    joined.receive(this, encodeHello(name, PRESETS[trade]));
  }

  send(packet: Uint8Array): void {
    this.received.push(decodeServerMessage(packet));
  }

  close(code: CloseCode): void {
    this.closedWith = code;
  }

  order(order: RoomOrder): void {
    this.#room.receive(this, encodeOrder(order));
  }

  addBot(bot: BotPlan): void {
    this.order({ order: OrderType.addBot, bot });
  }

  get plan(): PlanNews {
    const plan = this.received.findLast((message) => message.type === ServerMessageType.plan);
    if (plan === undefined) {
      throw new Error("Nobody has said how the room stands.");
    }
    return plan;
  }

  get roster(): readonly RosterEntry[] {
    return this.received.findLast((message) => message.type === ServerMessageType.roster)?.players ?? [];
  }
}

let room: Room;
let host: Member;

beforeEach(() => {
  room = new Room({
    hasHost: true,
    settings,
    bots: [],
    arenaOf: (map) => {
      if (map === MapId.dudPark) {
        return park;
      }
      return map === MapId.mortain ? new Arena(buildStage(mapOf(map))) : arena;
    },
    random: () => 0.5,
    visited: () => undefined,
  });
  host = new Member(room, "Ege");
});

describe("a room with a host", () => {
  it("waits for the host to start, then plays by their plan", () => {
    const friend = new Member(room, "Ada");
    host.addBot(ace);
    friend.order({ order: OrderType.start });
    expect(friend.plan).toMatchObject({ isPlaying: false, hostId: 0, selfId: 1, firstMap: VILLAGE.id });
    expect(friend.plan.members).toMatchObject([
      { id: 0, side: Side.west, name: "Ege" },
      { id: 1, side: Side.east, name: "Ada" },
      { id: 2, ...ace, name: null },
    ]);
    host.order({ order: OrderType.start });
    expect(friend.plan.isPlaying).toBe(true);
    expect(friend.roster).toMatchObject([
      { name: "Ege", team: Team.allies, isBot: false },
      { name: "Ada", team: Team.axis, isBot: false },
      { team: Team.axis, isBot: true, trade: Trade.marksman },
    ]);
  });

  it("obeys nobody else, except about the side that they are on", () => {
    const friend = new Member(room, "Ada");
    friend.addBot(ace);
    friend.order({ order: OrderType.settle, settings: { ...settings, hasFriendlyFire: true } });
    friend.order({ order: OrderType.remove, id: 0 });
    friend.order({ order: OrderType.move, side: Side.west });
    expect(host.plan).toMatchObject({ settings, members: [{ side: Side.west }, { side: Side.west }] });
    expect(host.plan.members).toHaveLength(2);
    room.leave(host);
    expect(friend.plan.hostId).toBe(1);
    friend.addBot(ace);
    expect(friend.plan.members).toHaveLength(2);
  });

  it("has only so many places, of which bots leave one to whoever comes", () => {
    for (let count = 0; count < MAX_PLAYERS; count += 1) {
      host.addBot(ace);
      host.addBot({ ...ace, side: Side.west });
    }
    expect(host.plan.members).toHaveLength(MAX_PLAYERS);
    const friend = new Member(room, "Ada");
    const countOn = (side: Side): number => host.plan.members.filter((member) => member.side === side).length;
    expect([countOn(Side.west), countOn(Side.east)]).toEqual([TEAM_SIZE, TEAM_SIZE]);
    expect(host.plan.members.filter(({ name }) => name !== null)).toHaveLength(2);
    room.leave(friend);
    expect(host.plan.members).toHaveLength(MAX_PLAYERS);
  });

  it("changes bots and takes them out, during a match too", () => {
    host.addBot(ace);
    host.order({ order: OrderType.start });
    const recruit = { side: Side.west, trade: Trade.gunner, difficulty: Difficulty.recruit };
    host.order({ order: OrderType.changeBot, id: 1, bot: recruit });
    expect(host.plan.members[1]).toEqual({ id: 1, ...recruit, name: null });
    expect(host.roster).toMatchObject([{ isBot: false }, { isBot: true, team: Team.allies, trade: Trade.gunner }]);
    host.order({ order: OrderType.remove, id: 1 });
    expect(host.roster).toHaveLength(1);
  });

  it("keeps both of two changes that were made at once", () => {
    host.addBot(ace);
    host.order({ order: OrderType.settle, settings: { mode: Mode.zones } });
    host.order({ order: OrderType.settle, settings: { map: MapId.berlin } });
    host.order({ order: OrderType.changeBot, id: 1, bot: { trade: null } });
    host.order({ order: OrderType.changeBot, id: 1, bot: { difficulty: Difficulty.recruit } });
    expect(host.plan.settings).toEqual({ ...settings, mode: Mode.zones, map: MapId.berlin });
    expect(host.plan.members[1]).toMatchObject({ side: ace.side, trade: null, difficulty: Difficulty.recruit });
  });

  it("clears a side of its bots at once, with those that had no place in football", () => {
    host.addBot({ ...ace, side: Side.west });
    for (let count = 0; count < 8; count += 1) {
      host.addBot(ace);
    }
    host.order({ order: OrderType.settle, settings: { mode: Mode.football } });
    expect(host.plan.members).toHaveLength(2 + FOOTBALL_TEAM_SIZE);
    host.order({ order: OrderType.clearBots, side: Side.east });
    expect(host.plan.members.map(({ side }) => side)).toEqual([Side.west, Side.west]);
    host.order({ order: OrderType.settle, settings: { mode: Mode.battle } });
    expect(host.plan.members).toHaveLength(2);
  });

  it("plays football with five on each side, whoever was too many", () => {
    for (let count = 0; count < 8; count += 1) {
      host.addBot(ace);
    }
    host.order({ order: OrderType.settle, settings: { mode: Mode.football } });
    const countOn = (side: Side): number => host.plan.members.filter((member) => member.side === side).length;
    expect([countOn(Side.west), countOn(Side.east)]).toEqual([1, FOOTBALL_TEAM_SIZE]);
    host.order({ order: OrderType.start });
    expect(host.plan.firstMap).toBe(MapId.dudPark);
    expect(host.roster).toHaveLength(1 + FOOTBALL_TEAM_SIZE);
    room.step();
    room.step();
    const news = host.received.findLast((message) => message.type === ServerMessageType.football);
    expect(news).toMatchObject({ strain: 0, nextAt: 0 });
    expect(news?.ball?.place[0]).toBe(512);
  });

  it("forgets the map of a battle for a last stand", () => {
    host.order({ order: OrderType.settle, settings: { mode: Mode.lastStand } });
    expect(host.plan.settings.map).toBeNull();
    host.order({ order: OrderType.settle, settings: { map: MapId.berlin } });
    expect(host.plan.settings.map).toBeNull();
  });

  it("lets people change sides during a match, and come back to the plan after it", () => {
    host.order({ order: OrderType.start });
    host.order({ order: OrderType.move, side: Side.east });
    expect(host.roster).toMatchObject([{ team: Team.axis }]);
    const command = { sequence: 40, input: idle({ yaw: 0, pitch: 0 }, { isCrouched: false }) };
    host.order({ order: OrderType.gather });
    expect(host.plan).toMatchObject({ isPlaying: false, members: [{ side: Side.east }] });
    // Sent before word of the end of that match had come.
    room.receive(host, encodeCommands({ seenTick: 0, commands: [command] }));
    host.order({ order: OrderType.start });
    room.receive(host, encodeCommands({ seenTick: 0, commands: [command] }));
    expect(host.closedWith).toBeNull();
    room.receive(host, encodeCommands({ seenTick: 0, commands: [{ ...command, sequence: 1 }] }));
    room.receive(host, encodeCommands({ seenTick: 0, commands: [command] }));
    expect(host.closedWith).toBe(CloseCode.malformedPacket);
  });

  it("sends away whom the host does not want", () => {
    const stranger = new Member(room, "Ada");
    host.order({ order: OrderType.remove, id: 1 });
    expect(stranger.closedWith).toBe(CloseCode.sentAway);
    expect(host.plan.members).toHaveLength(1);
  });

  it("brings everybody onto one side against the dead, if they are few enough", () => {
    host.addBot(ace);
    const friends = Array.from({ length: STAND_PLAYERS }, (_, index) => new Member(room, `Friend ${index}`));
    const stand = { ...settings, mode: Mode.lastStand };
    host.order({ order: OrderType.settle, settings: stand });
    expect(host.plan.settings.mode).toBe(Mode.battle);
    for (const friend of friends.slice(0, 1)) {
      room.leave(friend);
    }
    host.order({ order: OrderType.settle, settings: stand });
    expect(host.plan.settings.mode).toBe(Mode.lastStand);
    expect(host.plan.members.map(({ side }) => side)).toEqual(Array.from({ length: STAND_PLAYERS }, () => Side.west));
  });

  it("puts everybody at the position for a last stand, and tells them how it stands", () => {
    host.addBot(ace);
    const friend = new Member(room, "Ada");
    host.order({ order: OrderType.settle, settings: { ...settings, mode: Mode.lastStand } });
    expect(host.plan).toMatchObject({ settings: { mode: Mode.lastStand }, firstMap: MapId.mortain });
    host.order({ order: OrderType.start });
    for (let tick = 0; tick < 10; tick += 1) {
      room.step();
    }
    for (const { received } of [host, friend]) {
      const told = received.find((message) => message.type === ServerMessageType.stand);
      expect(told?.defenders.map(({ fate }) => fate)).toEqual([Fate.up, Fate.up]);
      expect(received.some((message) => message.type === ServerMessageType.horde)).toBe(true);
    }
  });

  it("tells everybody how it stands with the zones, if it is about them", () => {
    host.order({ order: OrderType.settle, settings: { ...settings, mode: Mode.zones } });
    host.order({ order: OrderType.start });
    for (let tick = 0; tick < 10; tick += 1) {
      room.step();
    }
    const told = host.received.find((message) => message.type === ServerMessageType.zones);
    expect(told?.zones).toEqual([FREE_ZONE, FREE_ZONE, FREE_ZONE]);
  });

  it("is open to strangers only during a match, and only if the host wants that", () => {
    expect(room.isOpen).toBe(false);
    host.order({ order: OrderType.settle, settings: { ...settings, isOpen: true } });
    expect(room.isOpen).toBe(false);
    host.order({ order: OrderType.start });
    expect(room.isOpen).toBe(true);
  });

  it("gives the loadout that somebody chooses before the match", () => {
    room.receive(host, encodeLoadout(PRESETS[Trade.gunner]));
    host.order({ order: OrderType.start });
    expect(host.roster).toMatchObject([{ trade: Trade.gunner }]);
  });
});
