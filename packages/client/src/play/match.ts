import { type Bullet, bulletTowards } from "@rookmarch/shared/combat/bullet";
import { FULL_HEALTH } from "@rookmarch/shared/combat/soldier";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerInput } from "@rookmarch/shared/movement/player";
import { hullAsSent, type TankPose } from "@rookmarch/shared/protocol/poses";
import type { HitNews, KillNews, RosterEntry, ShotNews, WreckNews } from "@rookmarch/shared/protocol/server-message";
import { Team } from "@rookmarch/shared/team";
import { type Berth, seatInReach } from "@rookmarch/shared/vehicles/boarding";
import { Seat } from "@rookmarch/shared/vehicles/tank";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { NetworkConditions } from "../network/simulated-network.ts";
import { RoomConnection } from "../room/room-connection.ts";
import { LocalPlayer } from "./local-player.ts";
import { Others, type Report } from "./others.ts";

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
  wrecked: (news: WreckNews) => void;
  /** The connection ended without `leave`. */
  closed: (closeCode: number) => void;
};

/** What the server alone decides about this computer's player. */
export type Condition = { health: number; respawnTicks: number };

/** The match in one room, from joining until `leave`. */
export class Match {
  readonly #connection: RoomConnection;
  readonly #events: MatchEvents;
  readonly #others = new Others();
  #player: LocalPlayer | null = null;
  /** All tanks by the newest word of the server. */
  #tanks: readonly TankPose[] = [];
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
      snapshotArrived: ({ tick, lastCommand, self, health, respawnTicks, others, tanks }) => {
        if (this.#player !== null) {
          this.#player.hulls = tanks.map(hullAsSent);
          this.#player.reconcile(lastCommand, self);
        }
        this.#tanks = tanks;
        this.#condition = { health, respawnTicks };
        this.#others.heard(tick, { poses: others, tanks }, performance.now());
      },
      othersFired: (shot) => {
        this.#comingShots.push(shot);
      },
      hit: events.hit,
      hurt: events.hurt,
      killed: events.killed,
      wrecked: events.wrecked,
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

  /** The side that the player is on. */
  get team(): Team {
    return this.roster.get(this.#room?.playerId ?? -1)?.team ?? Team.allies;
  }

  /** Lets time pass. True when the input was played, false when too little time has passed for that. */
  advance(now: number, seconds: number, input: PlayerInput): boolean {
    const shownTick = this.#others.tickAt(now);
    const due = this.#comingShots.filter(({ tick }) => tick <= shownTick);
    this.#comingShots = this.#comingShots.filter(({ tick }) => tick > shownTick);
    for (const { shooterId, weapon, from, yaw, pitch } of due) {
      this.#events.fired(shooterId, bulletTowards(weapon, from, yaw, pitch));
    }
    const { commands, bullets } = this.#player?.advance(seconds, input, this.ownTankAt(now)) ?? {
      commands: [],
      bullets: [],
    };
    if (commands.length > 0) {
      this.#connection.play({ seenTick: shownTick, commands });
    }
    for (const bullet of bullets) {
      this.#events.fired(this.#room?.playerId ?? 0, bullet);
    }
    return commands.length > 0;
  }

  /** Everyone else and all tanks as they are to be shown. The one that the player drives is up to date. */
  shownAt(now: number): Report {
    const { poses, tanks } = this.#others.at(now);
    const { ride } = this.#player?.actor ?? { ride: null };
    const driven = this.#player?.tank() ?? null;
    if (ride === null || driven === null) {
      return { poses, tanks };
    }
    return { poses, tanks: tanks.map((tank) => (tank.id === ride.tankId ? { ...tank, ...driven } : tank)) };
  }

  /** The tank that the player sits in as it is shown, null on foot. */
  ownTankAt(now: number): TankPose | null {
    const { ride } = this.#player?.actor ?? { ride: null };
    return ride === null ? null : (this.shownAt(now).tanks.find(({ id }) => id === ride.tankId) ?? null);
  }

  /** The free seat that the player could take now, or null. */
  get seatInReach(): Berth | null {
    const { soldier, ride } = this.#player?.actor ?? { soldier: null, ride: null };
    const isOnFoot = soldier?.isAlive === true && ride === null;
    return isOnFoot ? seatInReach(this.team, soldier.body.feet, this.#tanks) : null;
  }

  /** What is left of the tank that the player sits in, and whether its other seat is taken. */
  get ownTankCondition(): { health: number; hasCompany: boolean } | null {
    const { ride } = this.#player?.actor ?? { ride: null };
    const tank = this.#tanks.find(({ id }) => id === ride?.tankId);
    if (ride === null || tank === undefined) {
      return null;
    }
    return { health: tank.health, hasCompany: (ride.seat === Seat.driver ? tank.gunnerId : tank.driverId) !== null };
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
