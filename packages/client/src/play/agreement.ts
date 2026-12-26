import type { FirearmState } from "@rookmarch/shared/combat/firearm";
import type { Soldier } from "@rookmarch/shared/combat/soldier";
import { shortestTurn } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { Actor, Ride } from "@rookmarch/shared/vehicles/actor";
import { Seat, type TankState } from "@rookmarch/shared/vehicles/tank";

/** Browsers may round sines differently, by far less than this. */
const TOLERANCE = 1e-3;

/** Whether the server came to the same result as the prediction. */
export function agree(one: Actor, other: Actor): boolean {
  return isSameSoldier(one.soldier, other.soldier) && isSameRide(one.ride, other.ride);
}

/** Whether both are alive or dead, and in the same seat. What changes that is never predicted. */
export function isSameRole({ soldier, ride }: Actor, other: Actor): boolean {
  return (
    soldier.isAlive === other.soldier.isAlive && ride?.seat === other.ride?.seat && ride?.tankId === other.ride?.tankId
  );
}

function isSameSoldier({ body, arms, isAlive }: Soldier, other: Soldier): boolean {
  return (
    isAlive === other.isAlive &&
    body.isGrounded === other.body.isGrounded &&
    body.isCrouched === other.body.isCrouched &&
    arms.held === other.arms.held &&
    arms.drawTicks === other.arms.drawTicks &&
    isSameFirearm(arms.rifle, other.arms.rifle) &&
    isSameFirearm(arms.launcher, other.arms.launcher) &&
    isNear(body.feet, other.body.feet) &&
    isNear(body.velocity, other.body.velocity)
  );
}

function isSameRide(one: Ride | null, other: Ride | null): boolean {
  if (one === null || other === null) {
    return one === other;
  }
  if (one.tankId !== other.tankId) {
    return false;
  }
  if (one.seat === Seat.driver) {
    return other.seat === Seat.driver && isSameTank(one.tank, other.tank);
  }
  return other.seat === Seat.gunner && isSameFirearm(one.machineGun, other.machineGun);
}

function isSameTank(one: TankState, other: TankState): boolean {
  return (
    one.isGrounded === other.isGrounded &&
    isSameFirearm(one.gun, other.gun) &&
    isNear(one.place, other.place) &&
    isNear([one.speed, one.turn, one.fall], [other.speed, other.turn, other.fall]) &&
    isTurnedAlike([one.yaw, one.pitch, one.roll], [other.yaw, other.pitch, other.roll]) &&
    isTurnedAlike([one.turretYaw, one.gunPitch], [other.turretYaw, other.gunPitch])
  );
}

function isSameFirearm(one: FirearmState, other: FirearmState): boolean {
  return (
    one.rounds === other.rounds &&
    one.waitTicks === other.waitTicks &&
    one.reloadTicks === other.reloadTicks &&
    one.isTriggerFree === other.isTriggerFree
  );
}

function isNear(one: Position, other: Position): boolean {
  return one.every((value, axis) => Math.abs(value - (other[axis] ?? 0)) < TOLERANCE);
}

function isTurnedAlike(one: readonly number[], other: readonly number[]): boolean {
  return one.every((angle, index) => Math.abs(shortestTurn(angle, other[index] ?? 0)) < TOLERANCE);
}
