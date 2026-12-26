import type { PlayerInput } from "@rookmarch/shared/movement/player";
import type { PlayerPose, RosterEntry } from "@rookmarch/shared/protocol/server-message";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { NetworkConditions } from "../network/simulated-network.ts";
import { RoomConnection } from "../room/room-connection.ts";
import { LocalPlayer } from "./local-player.ts";
import { OtherPlayers } from "./other-players.ts";

/** A room and the name to play under in it. */
export type Visit = { code: string; name: string };

/** What a player inside a room knows of it. */
export type RoomState = {
  playerId: number;
  players: readonly RosterEntry[];
  /** Milliseconds to the server and back, null until measured. */
  latency: number | null;
};

export type MatchEvents = {
  roomChanged: (room: RoomState) => void;
  /** This computer's player starts, looking towards `yaw`. */
  spawned: (yaw: number) => void;
  /** The connection ended without `leave`. */
  closed: (closeCode: number) => void;
};

/** The match in one room, from joining until `leave`. */
export class Match {
  readonly #connection: RoomConnection;
  readonly #events: MatchEvents;
  readonly #others = new OtherPlayers();
  #player: LocalPlayer | null = null;
  #room: RoomState | null = null;

  constructor(world: VoxelWorld, { code, name }: Visit, conditions: NetworkConditions | null, events: MatchEvents) {
    this.#events = events;
    this.#connection = new RoomConnection(code, name, conditions, {
      welcomed: ({ playerId, feet, yaw }) => {
        this.#player = new LocalPlayer(world, feet);
        events.spawned(yaw);
        this.#show({ playerId, players: [], latency: null });
      },
      rosterChanged: (players) => {
        this.#update({ players });
      },
      latencyMeasured: (latency) => {
        this.#update({ latency });
      },
      snapshotArrived: ({ tick, lastCommand, self, others }) => {
        this.#player?.reconcile(lastCommand, self);
        this.#others.heard(tick, others, performance.now());
      },
      closed: events.closed,
    });
  }

  /** The player at this computer, null until the room has let them in. */
  get player(): LocalPlayer | null {
    return this.#player;
  }

  /** What the others are called, by their ids. */
  get names(): ReadonlyMap<number, string> {
    return new Map(this.#room?.players.map(({ id, name }) => [id, name]));
  }

  /** Lets time pass for this computer's player. */
  advance(seconds: number, input: PlayerInput): void {
    const commands = this.#player?.advance(seconds, input) ?? [];
    if (commands.length > 0) {
      this.#connection.command(commands);
    }
  }

  othersAt(now: number): readonly PlayerPose[] {
    return this.#others.posesAt(now);
  }

  leave(): void {
    this.#connection.leave();
  }

  /** The server says nothing about the room before its welcome. */
  #update(change: Partial<RoomState>): void {
    if (this.#room !== null) {
      this.#show({ ...this.#room, ...change });
    }
  }

  #show(room: RoomState): void {
    this.#room = room;
    this.#events.roomChanged(room);
  }
}
