import { ARSENAL } from "../combat/arsenal.ts";
import { type FirearmState, loaded, NO_FIREARM, type Trigger } from "../combat/firearm.ts";
import type { Position } from "../movement/collision.ts";
import type { PlayerInput } from "../movement/player.ts";
import { Team } from "../team.ts";
import type { Attitude } from "./attitude.ts";
import { NO_FAULTS, type TankFaults } from "./tank-faults.ts";
import { TankKind, type TankType } from "./tank-kinds.ts";
import { tankTraits } from "./tank-traits.ts";

/** Everything about a tank that carries over from one tick to the next, but for its crew and health. */
export type TankState = Attitude &
  TankType & {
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
    faults: TankFaults;
  };

/** What a driver asks for in one tick. Without an `aim` the turret stays as it is. */
export type TankOrders = Pick<PlayerInput, "forward" | "right"> & {
  trigger: Trigger;
  aim: Pick<PlayerInput, "yaw" | "pitch"> | null;
};

/** What a tank without a driver does: it rolls to a stop. */
export const NO_ORDERS: TankOrders = { forward: 0, right: 0, trigger: { fire: false, reload: false }, aim: null };

const SHERMAN: TankType = { kind: TankKind.medium, make: Team.allies };

/** One that has just come, on level ground. */
export function parkedTank(place: Position, yaw: number, { kind, make }: TankType = SHERMAN): TankState {
  const still = { speed: 0, turn: 0, fall: 0, isGrounded: true, turretYaw: 0, gunPitch: 0 };
  const weapon = tankTraits({ kind, make }).gun;
  const gun = weapon === null ? NO_FIREARM : loaded(ARSENAL[weapon]);
  return { kind, make, place, yaw: Math.fround(yaw), pitch: 0, roll: 0, ...still, gun, faults: NO_FAULTS };
}
