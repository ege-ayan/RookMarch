import { DurableObject } from "cloudflare:workers";

import { RoomAvailability, type RoomStatistics, RoomVisibility } from "@rookmarch/shared/lobby";
import { MapId } from "@rookmarch/shared/maps/game-map";
import { Mode, ROOM_FOR } from "@rookmarch/shared/rules";
import { z } from "zod";

import { MatchRoom } from "../match/match-room.ts";
import { mapsFor, nightMapsFor } from "../match/rotation.ts";
import { TickSchedule } from "../match/tick-schedule.ts";
import { arenaOf } from "./arenas.ts";
import { lobbyStub } from "./stubs.ts";
import { WebSocketConnection } from "./web-socket-connection.ts";

/** How long an empty room waits for someone to come, or come back, before it closes. */
const EMPTY_ROOM_LIFETIME_MS = 2 * 60 * 1000;

const RECORD_KEY = "room";
const roomRecord = z.object({
  code: z.string(),
  mode: z.enum(Mode).default(Mode.battle),
  visibility: z.enum(RoomVisibility),
  hasBots: z.boolean().default(true),
  hasFriendlyFire: z.boolean().default(false),
  map: z.enum(MapId).nullable().default(null),
});
type RoomRecord = z.infer<typeof roomRecord>;

/** Runs one room's match and closes the room once nobody is connected to it. */
export class RoomObject extends DurableObject<Env> {
  /** Null until somebody comes. */
  #match: MatchRoom | null = null;
  // One stub for every report, as calls on the same stub arrive in order.
  readonly #lobby = lobbyStub(this.env);
  readonly #connections = new Set<WebSocketConnection>();
  #loop: { timer: ReturnType<typeof setTimeout>; schedule: TickSchedule } | null = null;

  /** False when this code already belongs to an open room. */
  async open(record: RoomRecord): Promise<boolean> {
    if ((await this.#record()) !== null) {
      return false;
    }
    await this.ctx.storage.put(RECORD_KEY, record);
    await this.#closeLater();
    return true;
  }

  async availability(): Promise<RoomAvailability> {
    const record = await this.#record();
    if (record === null) {
      return RoomAvailability.missing;
    }
    return this.#playerCount < ROOM_FOR[record.mode] ? RoomAvailability.open : RoomAvailability.full;
  }

  statistics(): RoomStatistics {
    const lateness = this.#loop?.schedule.lateness;
    return {
      players: this.#playerCount,
      ticks: lateness?.count ?? 0,
      lateness: lateness?.report() ?? { median: 0, p99: 0, worst: 0 },
    };
  }

  /** Answers a WebSocket upgrade. */
  override async fetch(): Promise<Response> {
    const record = await this.#record();
    if (record === null) {
      return new Response(null, { status: 404 });
    }
    const { 0: client, 1: server } = new WebSocketPair();
    this.#serve(server, record);
    return new Response(null, { status: 101, webSocket: client });
  }

  override async alarm(): Promise<void> {
    const record = await this.#record();
    if (record === null) {
      return;
    }
    if (this.#connections.size > 0) {
      await this.#closeLater();
      await this.#report(record);
      return;
    }
    // Deleted before anything else is awaited, so nobody can connect to a room that is closing.
    await this.ctx.storage.deleteAll();
    if (record.visibility === RoomVisibility.public) {
      await this.#lobby.forget(record.code);
    }
  }

  get #playerCount(): number {
    return this.#match?.playerCount ?? 0;
  }

  #serve(socket: WebSocket, record: RoomRecord): void {
    this.#match ??= roomFor(record);
    const match = this.#match;
    const connection = new WebSocketConnection(socket);
    socket.binaryType = "arraybuffer";
    socket.accept();
    this.#connections.add(connection);
    socket.addEventListener("message", ({ data }) => {
      // Text is no packet of ours; an empty one is refused as malformed.
      const packet = data instanceof ArrayBuffer ? new Uint8Array(data) : new Uint8Array();
      this.#tracked(record, () => {
        match.receive(connection, packet);
      });
    });
    const leave = (): void => {
      this.#tracked(record, () => {
        match.leave(connection);
      });
      if (this.#connections.delete(connection) && this.#connections.size === 0) {
        this.ctx.waitUntil(this.#closeLater());
      }
    };
    socket.addEventListener("close", leave);
    socket.addEventListener("error", leave);
  }

  /** Runs a change to the match, then follows up if it changed how many players there are. */
  #tracked(record: RoomRecord, change: () => void): void {
    const before = this.#playerCount;
    change();
    const after = this.#playerCount;
    if (after === before) {
      return;
    }
    if (after === 0) {
      this.#stopLoop();
    } else {
      this.#startLoop();
    }
    this.ctx.waitUntil(this.#report(record));
  }

  #startLoop(): void {
    if (this.#loop === null) {
      this.#awaitTick(new TickSchedule(Date.now()));
    }
  }

  /** Each tick gets a timer of its own: an interval cannot last a 60th of a second exactly. */
  #awaitTick(schedule: TickSchedule): void {
    const timer = setTimeout(
      () => {
        const owed = schedule.take(Date.now());
        this.#awaitTick(schedule);
        for (let step = 0; step < owed; step += 1) {
          this.#match?.step();
        }
      },
      Math.ceil(schedule.untilNext(Date.now())),
    );
    this.#loop = { timer, schedule };
  }

  #stopLoop(): void {
    if (this.#loop !== null) {
      clearTimeout(this.#loop.timer);
      this.#loop = null;
    }
  }

  /** Sets the alarm, which closes the room if it is empty by then. */
  async #closeLater(): Promise<void> {
    await this.ctx.storage.setAlarm(Date.now() + EMPTY_ROOM_LIFETIME_MS);
  }

  async #report({ code, mode, visibility }: RoomRecord): Promise<void> {
    if (visibility === RoomVisibility.public) {
      await this.#lobby.report(code, { mode, players: this.#playerCount });
    }
  }

  async #record(): Promise<RoomRecord | null> {
    return roomRecord.nullable().parse((await this.ctx.storage.get(RECORD_KEY)) ?? null);
  }
}

function roomFor({ mode, map, hasBots, hasFriendlyFire }: RoomRecord): MatchRoom {
  return new MatchRoom({
    mode,
    maps: mode === Mode.night ? nightMapsFor(map) : mapsFor(map, Math.random),
    arenaOf,
    hasBots,
    hasFriendlyFire,
    random: Math.random,
  });
}
