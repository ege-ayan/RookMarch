import { DurableObject } from "cloudflare:workers";

import { RoomAvailability, type RoomStatistics } from "@rookmarch/shared/lobby";
import { Hour } from "@rookmarch/shared/maps/hour";
import { type BotPlan, Difficulty, SIDES, usualLengthOf } from "@rookmarch/shared/room-plan";
import { Mode, ROOM_FOR, SIDE_FOR } from "@rookmarch/shared/rules";
import { z } from "zod";

import { Room, type Visit } from "../match/room.ts";
import { TickSchedule } from "../match/tick-schedule.ts";
import { arenaOf, loadArenas } from "./arenas.ts";
import type { KnownRoom } from "./lobby-object.ts";
import { lobbyStub } from "./stubs.ts";
import { WebSocketConnection } from "./web-socket-connection.ts";

/** How long an empty room waits for someone to come, or come back, before it closes. */
const EMPTY_ROOM_LIFETIME_MS = 2 * 60 * 1000;

/** Stands for somebody who left without having been in the battle. */
const NEVER = -1;

const RECORD_KEY = "room";
const roomRecord = z.object({
  code: z.string(),
  mode: z.enum(Mode).default(Mode.zones),
  /** Whether whoever opened it prepares its matches, or quick play sends people here. */
  hasHost: z.boolean().default(false),
});
type RoomRecord = z.infer<typeof roomRecord>;

/** Quick play finds a full battle, whoever is there. */
function regularsFor(mode: Mode): BotPlan[] {
  return SIDES.flatMap((side) =>
    Array.from({ length: SIDE_FOR[mode] }, () => ({ side, trade: null, difficulty: Difficulty.regular })),
  );
}

/** Runs one room and closes it once nobody is connected to it. */
export class RoomObject extends DurableObject<Env> {
  /** Null until somebody comes. */
  #room: Room | null = null;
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
    // Somebody is about to come.
    this.ctx.waitUntil(loadArenas(this.env.ASSETS));
    return true;
  }

  async availability(): Promise<RoomAvailability> {
    const record = await this.#record();
    if (record === null) {
      return RoomAvailability.missing;
    }
    return this.#playerCount < ROOM_FOR[this.#room?.mode ?? record.mode]
      ? RoomAvailability.open
      : RoomAvailability.full;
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
    await loadArenas(this.env.ASSETS);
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
    await this.#lobby.forget(record.code);
  }

  get #playerCount(): number {
    return this.#room?.playerCount ?? 0;
  }

  #serve(socket: WebSocket, record: RoomRecord): void {
    this.#room ??= roomFor(record, (visit) => {
      this.#count(record, visit);
    });
    const room = this.#room;
    const connection = new WebSocketConnection(socket);
    socket.binaryType = "arraybuffer";
    socket.accept();
    this.#connections.add(connection);
    socket.addEventListener("message", ({ data }) => {
      // Text is no packet of ours; an empty one is refused as malformed.
      const packet = data instanceof ArrayBuffer ? new Uint8Array(data) : new Uint8Array();
      this.#tracked(record, () => {
        room.receive(connection, packet);
      });
    });
    const leave = (): void => {
      this.#tracked(record, () => {
        room.leave(connection);
      });
      if (this.#connections.delete(connection) && this.#connections.size === 0) {
        this.ctx.waitUntil(this.#closeLater());
      }
    };
    socket.addEventListener("close", leave);
    socket.addEventListener("error", leave);
  }

  /** Runs a change to the room, which lives while somebody is there, and tells quick play what it has to know. */
  #tracked(record: RoomRecord, change: () => void): void {
    const before = this.#entryOf(record);
    change();
    if (this.#playerCount === 0) {
      this.#stopLoop();
    } else {
      this.#startLoop();
    }
    const after = this.#entryOf(record);
    if (after.players !== before.players || after.mode !== before.mode || after.isOpen !== before.isOpen) {
      this.ctx.waitUntil(this.#report(record));
    }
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
          this.#room?.step();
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

  /** What the lobby has to know of this room. */
  #entryOf({ mode, hasHost }: RoomRecord): KnownRoom {
    const room = this.#room;
    return { mode: room?.mode ?? mode, players: this.#playerCount, isOpen: room?.isOpen ?? !hasHost };
  }

  async #report(record: RoomRecord): Promise<void> {
    await this.#lobby.report(record.code, this.#entryOf(record));
  }

  /** Writes down that somebody was here, but not who. */
  #count({ hasHost }: RoomRecord, { seconds, secondsToBattle, matches }: Visit): void {
    this.env.VISITS.writeDataPoint({
      indexes: [hasHost ? "own room" : "quick match"],
      doubles: [seconds, secondsToBattle ?? NEVER, matches, this.#playerCount],
    });
  }

  async #record(): Promise<RoomRecord | null> {
    return roomRecord.nullable().parse((await this.ctx.storage.get(RECORD_KEY)) ?? null);
  }
}

function roomFor({ mode, hasHost }: RoomRecord, visited: (visit: Visit) => void): Room {
  return new Room({
    hasHost,
    settings: {
      mode,
      map: null,
      hour: hasHost ? Hour.day : null,
      nightAct: 1,
      ...usualLengthOf(mode),
      hasFriendlyFire: false,
      isOpen: false,
    },
    bots: hasHost ? [] : regularsFor(mode),
    arenaOf,
    random: Math.random,
    visited,
  });
}
