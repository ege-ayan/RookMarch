import type { FirearmState } from "@rookmarch/shared/combat/firearm";
import type { Arms, Soldier } from "@rookmarch/shared/combat/soldier";
import { shortestTurn } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { Actor, Ride } from "@rookmarch/shared/vehicles/actor";
import type { PlaneState } from "@rookmarch/shared/vehicles/plane";
import { PLANE_FAULTS } from "@rookmarch/shared/vehicles/plane-faults";
import { Seat } from "@rookmarch/shared/vehicles/seats";
import type { TankState } from "@rookmarch/shared/vehicles/tank";
import { TANK_FAULTS } from "@rookmarch/shared/vehicles/tank-faults";

/** Browsers may round sines differently, by far less than this. */
const TOLERANCE = 1e-3;

/** Whether the server came to the same result as the prediction. */
export function agree(one: Actor, other: Actor): boolean {
  return isSameSoldier(one.soldier, other.soldier) && isSameRide(one.ride, other.ride);
}

/** Hands may calm down a tick apart where a speed is rounded differently. */
const UNREST_TOLERANCE = 1;

/** Whether both are alive or dead, in the same seat, and equipped alike. What changes that is never predicted. */
export function isSameRole({ soldier, ride }: Actor, other: Actor): boolean {
  return (
    soldier.isAlive === other.soldier.isAlive &&
    soldier.isDown === other.soldier.isDown &&
    soldier.drinks === other.soldier.drinks &&
    soldier.slowTicks === other.soldier.slowTicks &&
    areSameWeapons(soldier.arms, other.soldier.arms) &&
    !isRestocked(soldier.arms, other.soldier.arms) &&
    berthOf(ride) === berthOf(other.ride) &&
    !isBroken(ride, other.ride)
  );
}

/** Whether something in the player's vehicle is broken `later` that worked before. */
function isBroken(ride: Ride | null, later: Ride | null): boolean {
  if (ride?.seat === Seat.pilot && later?.seat === Seat.pilot) {
    const { faults, isLost } = ride.plane;
    return (later.plane.isLost && !isLost) || PLANE_FAULTS.some((fault) => later.plane.faults[fault] && !faults[fault]);
  }
  if (ride?.seat !== Seat.driver || later?.seat !== Seat.driver) {
    return false;
  }
  return TANK_FAULTS.some((fault) => later.tank.faults[fault] > ride.tank.faults[fault]);
}

function areSameWeapons({ weapons: one, thrown }: Arms, { weapons: other, thrown: otherThrown }: Arms): boolean {
  return (
    one.first === other.first && one.second === other.second && one.blade === other.blade && thrown === otherThrown
  );
}

/** Whether a box of ammunition has given `later` more than there was. */
function isRestocked(arms: Arms, later: Arms): boolean {
  const spares = ({ first, second }: Arms): number => (first.reserve ?? 0) + (second.reserve ?? 0);
  return later.thrownLeft > arms.thrownLeft || spares(later) > spares(arms);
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
    case Seat.gun:
      return `gun ${ride.gunId}`;
  }
}

function isSameSoldier({ body, arms, isAlive, isDown, slowTicks, drinks }: Soldier, other: Soldier): boolean {
  return (
    isAlive === other.isAlive &&
    isDown === other.isDown &&
    slowTicks === other.slowTicks &&
    drinks === other.drinks &&
    body.isGrounded === other.body.isGrounded &&
    body.isCrouched === other.body.isCrouched &&
    body.isProne === other.body.isProne &&
    body.isParachuting === other.body.isParachuting &&
    body.hasParachute === other.body.hasParachute &&
    body.climbTicks === other.body.climbTicks &&
    body.airTicks === other.body.airTicks &&
    Math.abs(body.sink - other.body.sink) < TOLERANCE &&
    body.lean.every((metres, axis) => Math.abs(metres - (other.body.lean[axis] ?? 0)) < TOLERANCE) &&
    isNear(body.feet, other.body.feet) &&
    isNear(body.velocity, other.body.velocity) &&
    areSameArms(arms, other.arms)
  );
}

function areSameArms(one: Arms, other: Arms): boolean {
  return (
    areSameWeapons(one, other) &&
    one.slot === other.slot &&
    one.drawTicks === other.drawTicks &&
    one.raiseTicks === other.raiseTicks &&
    one.thrownLeft === other.thrownLeft &&
    one.throwTicks === other.throwTicks &&
    one.blowTicks === other.blowTicks &&
    Math.abs(one.unrest - other.unrest) <= UNREST_TOLERANCE &&
    isSameFirearm(one.first, other.first) &&
    isSameFirearm(one.second, other.second) &&
    isSameFirearm(one.blade, other.blade)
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
    case Seat.gun:
      return other.seat === Seat.gun && isSameFirearm(one.gun, other.gun) && isNear(one.place, other.place);
  }
}

function isSamePlane(one: PlaneState, other: PlaneState): boolean {
  return (
    one.kind === other.kind &&
    one.fuel === other.fuel &&
    one.oil === other.oil &&
    one.isLost === other.isLost &&
    PLANE_FAULTS.every((fault) => one.faults[fault] === other.faults[fault]) &&
    isSameFirearm(one.guns, other.guns) &&
    isSameFirearm(one.bombs, other.bombs) &&
    isNear(one.place, other.place) &&
    isNear([one.speed, one.turn, one.climb], [other.speed, other.turn, other.climb]) &&
    Math.abs(one.spin - other.spin) < TOLERANCE &&
    isTurnedAlike([one.yaw, one.pitch, one.roll], [other.yaw, other.pitch, other.roll])
  );
}

function isSameTank(one: TankState, other: TankState): boolean {
  return (
    one.kind === other.kind &&
    one.isGrounded === other.isGrounded &&
    TANK_FAULTS.every((fault) => one.faults[fault] === other.faults[fault]) &&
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
    one.isTriggerFree === other.isTriggerFree &&
    one.reserve === other.reserve
  );
}

function isNear(one: Position, other: Position): boolean {
  return one.every((value, axis) => Math.abs(value - (other[axis] ?? 0)) < TOLERANCE);
}

function isTurnedAlike(one: readonly number[], other: readonly number[]): boolean {
  return one.every((angle, index) => Math.abs(shortestTurn(angle, other[index] ?? 0)) < TOLERANCE);
}
