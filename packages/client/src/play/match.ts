import { type Bullet, bulletTowards } from "@rookmarch/shared/combat/bullet";
import { FULL_HEALTH } from "@rookmarch/shared/combat/soldier";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerInput } from "@rookmarch/shared/movement/player";
import type { HitNews, KillNews, PlayerPose, RosterEntry, ShotNews } from "@rookmarch/shared/protocol/server-message";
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
  /** This computer's player starts or comes back, looking towards `yaw`. */
  spawned: (yaw: number) => void;
  /** Someone fires, this computer's player included. */
  fired: (shooterId: number, bullet: Bullet) => void;
  /** This computer's player has hit someone. */
  hit: (news: HitNews) => void;
  /** This computer's player was hit by someone who fired from there. */
  hurt: (from: Position) => void;
  killed: (news: KillNews) => void;
  /** The connection ended without `leave`. */
  closed: (closeCode: number) => void;
};

/** What the server alone decides about this computer's player. */
export type Condition = { health: number; respawnTicks: number };

/** The match in one room, from joining until `leave`. */
export class Match {
  readonly #connection: RoomConnection;
  readonly #events: MatchEvents;
  readonly #others = new OtherPlayers();
  #player: LocalPlayer | null = null;
  #condition: Condition = { health: FULL_HEALTH, respawnTicks: 0 };
  #room: RoomState | null = null;
  /** Shots of others, who are shown a little in the past and so have not fired yet. */
  #comingShots: ShotNews[] = [];

  constructor(world: VoxelWorld, { code, name }: Visit, conditions: NetworkConditions | null, events: MatchEvents) {
    this.#events = events;
    this.#connection = new RoomConnection(code, name, conditions, {
      welcomed: ({ playerId, feet, yaw }) => {
        this.#player = new LocalPlayer(world, playerId, feet);
        events.spawned(yaw);
        this.#show({ playerId, players: [], latency: null });
      },
      rosterChanged: (players) => {
        this.#update({ players });
      },
      latencyMeasured: (latency) => {
        this.#update({ latency });
      },
      snapshotArrived: ({ tick, lastCommand, self, health, respawnTicks, others }) => {
        this.#player?.reconcile(lastCommand, self);
        this.#condition = { health, respawnTicks };
        this.#others.heard(tick, others, performance.now());
      },
      othersFired: (shot) => {
        this.#comingShots.push(shot);
      },
      hit: events.hit,
      hurt: events.hurt,
      killed: events.killed,
      spawned: events.spawned,
      closed: events.closed,
    });
  }

  /** The player at this computer, null until the room has let them in. */
  get player(): LocalPlayer | null {
    return this.#player;
  }

  get condition(): Condition {
    return this.#condition;
  }

  /** Null until the room has let the player in. */
  get room(): RoomState | null {
    return this.#room;
  }

  /** Everyone in the room by their ids. */
  get roster(): ReadonlyMap<number, RosterEntry> {
    return new Map(this.#room?.players.map((entry) => [entry.id, entry]));
  }

  /** Lets time pass. True when the input was played, false when too little time has passed for that. */
  advance(now: number, seconds: number, input: PlayerInput): boolean {
    const shownTick = this.#others.tickAt(now);
    const due = this.#comingShots.filter(({ tick }) => tick <= shownTick);
    this.#comingShots = this.#comingShots.filter(({ tick }) => tick > shownTick);
    for (const { shooterId, from, yaw, pitch } of due) {
      this.#events.fired(shooterId, bulletTowards(from, yaw, pitch));
    }
    const { commands, bullets } = this.#player?.advance(seconds, input) ?? { commands: [], bullets: [] };
    if (commands.length > 0) {
      this.#connection.play({ seenTick: shownTick, commands });
    }
    for (const bullet of bullets) {
      this.#events.fired(this.#room?.playerId ?? 0, bullet);
    }
    return commands.length > 0;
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
