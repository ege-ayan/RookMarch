import { CANNON } from "../combat/arsenal.ts";
import { type FirearmState, loaded, type Trigger } from "../combat/firearm.ts";
import type { Position } from "../movement/collision.ts";
import type { PlayerInput } from "../movement/player.ts";
import { TEAMS, type Team } from "../team.ts";
import type { Attitude } from "./attitude.ts";

export const TANKS_PER_TEAM = 2;
export const TANK_COUNT = TANKS_PER_TEAM * TEAMS.length;
export const FULL_TANK_HEALTH = 1000;

export const Seat = { driver: 0, gunner: 1 } as const;
export type Seat = (typeof Seat)[keyof typeof Seat];

/** Everything about a tank that carries over from one tick to the next, but for its crew and health. */
export type TankState = Attitude & {
  /** The middle of the underside. */
  place: Position;
  /** Metres per second, forwards. */
  speed: number;
  /** Radians per second, to the left. */
  turn: number;
  /** Metres per second, downwards. */
  fall: number;
  isGrounded: boolean;
  /** As measured in the hull, 0 straight ahead. */
  turretYaw: number;
  /** As measured in the hull, 0 level with it. */
  gunPitch: number;
  gun: FirearmState;
};

/** What a driver asks for in one tick. Without an `aim` the turret stays as it is. */
export type TankOrders = Pick<PlayerInput, "forward" | "right"> & {
  trigger: Trigger;
  aim: Pick<PlayerInput, "yaw" | "pitch"> | null;
};

/** What a tank without a driver does: it rolls to a stop. */
export const NO_ORDERS: TankOrders = { forward: 0, right: 0, trigger: { fire: false, reload: false }, aim: null };

export function parkedTank(place: Position, yaw: number): TankState {
  const still = { speed: 0, turn: 0, fall: 0, isGrounded: true, turretYaw: 0, gunPitch: 0 };
  return { place, yaw: Math.fround(yaw), pitch: 0, roll: 0, ...still, gun: loaded(CANNON) };
}

/** The first tanks are those of the first team. */
export function teamOfTank(id: number): Team {
  const team = TEAMS[Math.floor(id / TANKS_PER_TEAM)];
  if (team === undefined) {
    throw new RangeError(`There is no tank ${id}.`);
  }
  return team;
}
