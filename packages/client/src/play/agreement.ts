import type { FirearmState } from "@rookmarch/shared/combat/firearm";
import type { Soldier } from "@rookmarch/shared/combat/soldier";
import { shortestTurn } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { Actor, Ride } from "@rookmarch/shared/vehicles/actor";
import type { PlaneState } from "@rookmarch/shared/vehicles/plane";
import { Seat } from "@rookmarch/shared/vehicles/seats";
import type { TankState } from "@rookmarch/shared/vehicles/tank";

/** Browsers may round sines differently, by far less than this. */
const TOLERANCE = 1e-3;

/** Whether the server came to the same result as the prediction. */
export function agree(one: Actor, other: Actor): boolean {
  return isSameSoldier(one.soldier, other.soldier) && isSameRide(one.ride, other.ride);
}

/** Whether both are alive or dead, in the same seat, and armed alike. What changes that is never predicted. */
export function isSameRole({ soldier, ride }: Actor, other: Actor): boolean {
  return (
    soldier.isAlive === other.soldier.isAlive &&
    soldier.arms.primary === other.soldier.arms.primary &&
    berthOf(ride) === berthOf(other.ride)
  );
}

/** Tells every seat of every vehicle from any other. */
function berthOf(ride: Ride | null): string {
  if (ride === null) {
    return "on foot";
  }
  switch (ride.seat) {
    case Seat.driver:
    case Seat.gunner:
      return `${ride.seat} of tank ${ride.tankId}`;
    case Seat.pilot:
      return `aircraft ${ride.planeId}`;
    case Seat.flak:
      return `flak gun ${ride.flakId}`;
  }
}

function isSameSoldier({ body, arms, isAlive }: Soldier, other: Soldier): boolean {
  return (
    isAlive === other.isAlive &&
    body.isGrounded === other.body.isGrounded &&
    body.isCrouched === other.body.isCrouched &&
    body.isParachuting === other.body.isParachuting &&
    arms.primary === other.arms.primary &&
    arms.holdsLauncher === other.arms.holdsLauncher &&
    arms.drawTicks === other.arms.drawTicks &&
    arms.grenades === other.arms.grenades &&
    arms.throwTicks === other.arms.throwTicks &&
    isSameFirearm(arms.main, other.arms.main) &&
    isSameFirearm(arms.launcher, other.arms.launcher) &&
    isNear(body.feet, other.body.feet) &&
    isNear(body.velocity, other.body.velocity)
  );
}

function isSameRide(one: Ride | null, other: Ride | null): boolean {
  if (one === null || other === null || berthOf(one) !== berthOf(other)) {
    return one === other;
  }
  switch (one.seat) {
    case Seat.driver:
      return other.seat === Seat.driver && isSameTank(one.tank, other.tank);
    case Seat.gunner:
      return other.seat === Seat.gunner && isSameFirearm(one.machineGun, other.machineGun);
    case Seat.pilot:
      return other.seat === Seat.pilot && isSamePlane(one.plane, other.plane);
    case Seat.flak:
      return other.seat === Seat.flak && isSameFirearm(one.gun, other.gun) && isNear(one.place, other.place);
  }
}

function isSamePlane(one: PlaneState, other: PlaneState): boolean {
  return (
    isSameFirearm(one.guns, other.guns) &&
    isSameFirearm(one.bombs, other.bombs) &&
    isNear(one.place, other.place) &&
    isNear([one.speed, one.turn, one.climb], [other.speed, other.turn, other.climb]) &&
    isTurnedAlike([one.yaw, one.pitch, one.roll], [other.yaw, other.pitch, other.roll])
  );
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
