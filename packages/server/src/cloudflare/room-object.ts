import { DurableObject } from "cloudflare:workers";

import { RoomAvailability, type RoomStatistics, RoomVisibility } from "@rookmarch/shared/lobby";
import { buildVillage } from "@rookmarch/shared/maps/village";
import { MAX_PLAYERS } from "@rookmarch/shared/rules";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { z } from "zod";

import { WalkGrid } from "../bots/walk-grid.ts";
import { MatchRoom } from "../match/match-room.ts";
import { TickSchedule } from "../match/tick-schedule.ts";
import { lobbyStub } from "./stubs.ts";
import { WebSocketConnection } from "./web-socket-connection.ts";

/** How long an empty room waits for someone to come, or come back, before it closes. */
const EMPTY_ROOM_LIFETIME_MS = 2 * 60 * 1000;

const RECORD_KEY = "room";
const roomRecord = z.object({
  code: z.string(),
  visibility: z.enum(RoomVisibility),
  hasBots: z.boolean().default(true),
  hasFriendlyFire: z.boolean().default(false),
});
type RoomRecord = z.infer<typeof roomRecord>;

/** Runs one room's match and closes the room once nobody is connected to it. */
export class RoomObject extends DurableObject<Env> {
  readonly #match = new MatchRoom(village().world.copy());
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
    if ((await this.#record()) === null) {
      return RoomAvailability.missing;
    }
    return this.#match.playerCount < MAX_PLAYERS ? RoomAvailability.open : RoomAvailability.full;
  }

  statistics(): RoomStatistics {
    const lateness = this.#loop?.schedule.lateness;
    return {
      players: this.#match.playerCount,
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

  #serve(socket: WebSocket, record: RoomRecord): void {
    if (record.hasBots) {
      this.#match.fillWithBots(village().grid, Math.random);
    }
    this.#match.hasFriendlyFire = record.hasFriendlyFire;
    const connection = new WebSocketConnection(socket);
    socket.binaryType = "arraybuffer";
    socket.accept();
    this.#connections.add(connection);
    socket.addEventListener("message", ({ data }) => {
      // Text is no packet of ours; an empty one is refused as malformed.
      const packet = data instanceof ArrayBuffer ? new Uint8Array(data) : new Uint8Array();
      this.#tracked(record, () => {
        this.#match.receive(connection, packet);
      });
    });
    const leave = (): void => {
      this.#tracked(record, () => {
        this.#match.leave(connection);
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
    const before = this.#match.playerCount;
    change();
    const after = this.#match.playerCount;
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
          this.#match.step();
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

  async #report({ code, visibility }: RoomRecord): Promise<void> {
    if (visibility === RoomVisibility.public) {
      await this.#lobby.report(code, this.#match.playerCount);
    }
  }

  async #record(): Promise<RoomRecord | null> {
    return roomRecord.nullable().parse((await this.ctx.storage.get(RECORD_KEY)) ?? null);
  }
}

type Village = { world: VoxelWorld; grid: WalkGrid };

/** Building the map holds up every other room on this machine, so it is done once for all of them. */
let built: Village | null = null;

function village(): Village {
  if (built === null) {
    const world = new VoxelWorld();
    buildVillage(world);
    built = { world, grid: WalkGrid.over(world) };
  }
  return built;
}
