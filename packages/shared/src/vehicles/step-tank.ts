import { ARSENAL } from "../combat/arsenal.ts";
import { stepFirearm } from "../combat/firearm.ts";
import { directionOf, lookAlong, shortestTurn, wrapped } from "../movement/angles.ts";
import type { Position } from "../movement/collision.ts";
import type { Hull } from "../movement/hulls.ts";
import { TICKS_PER_SECOND } from "../rules.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import { turnedIn } from "./attitude.ts";
import { obstruction, overlaps, restOf } from "./footprint.ts";
import type { TankOrders, TankState } from "./tank.ts";
import { TANK_TRAITS } from "./tank-kinds.ts";

const TICK_SECONDS = 1 / TICKS_PER_SECOND;

/** Metres per second, per second. */
const BRAKING = 9;
const GRAVITY = 14;
const FALL_SPEED_LIMIT = 40;
/** The share of its speed that a tank would lose going straight up. */
const LOST_UPHILL = 0.9;

/** Radians per second of a medium tank, standing and at full speed. */
const TURN_RATE = { standing: 0.95, driving: 0.7 } as const;
/** Radians per second, per second. */
const TURN_ACCELERATION = 3.2;
/** A tank against a wall may move this far to be able to turn. */
const NUDGE_METRES = 0.06;

/** Higher above the ground than this, the tracks grip nothing. */
const GRIP_METRES = 0.4;
/** How much of the way to where it rests a tank goes in one tick, as if on springs. */
const SPRING_SHARE = 0.2;
const LEAN_SHARE = 0.14;

/**
 * Plays one tick of a tank among the hulls of the others. The same arguments always give the same
 * result, rounded to 32 bits so that it stays the same when it is sent.
 */
export function stepTank(
  world: VoxelWorld,
  tank: TankState,
  orders: TankOrders,
  others: readonly Hull[],
): { tank: TankState; hasFired: boolean } {
  const site = new Site(world, others);
  const driven = drive(site, turned(site, tank, orders.right), orders.forward);
  const { state: gun, hasFired } = stepFirearm(ARSENAL[TANK_TRAITS[tank.kind].gun], tank.gun, orders.trigger);
  return { tank: rounded({ ...aimed(settled(world, driven), orders.aim), gun }), hasFired };
}

/** Knows where a tank may go. */
class Site {
  readonly #world: VoxelWorld;
  readonly #others: readonly Hull[];

  constructor(world: VoxelWorld, others: readonly Hull[]) {
    this.#world = world;
    this.#others = others;
  }

  /** A tank that is already stuck in something may move in every way that does not make it worse. */
  allows(from: TankState, to: TankState): boolean {
    const blocks = obstruction(this.#world, to);
    if (blocks > 0 && blocks > obstruction(this.#world, from)) {
      return false;
    }
    return this.#others.every((other) => !overlaps(to, other) || isLeaving(from, to, other));
  }
}

function isLeaving(from: TankState, to: TankState, other: Hull): boolean {
  const distanceOf = ({ place }: TankState): number => Math.hypot(place[0] - other.place[0], place[2] - other.place[2]);
  return overlaps(from, other) && distanceOf(to) >= distanceOf(from);
}

function turned(site: Site, tank: TankState, right: number): TankState {
  const { speed, agility } = TANK_TRAITS[tank.kind];
  const haste = Math.min(1, Math.abs(tank.speed) / speed);
  const rate = agility * (TURN_RATE.standing + (TURN_RATE.driving - TURN_RATE.standing) * haste);
  const wanted = tank.isGrounded ? -right * rate : 0;
  const turn = approach(tank.turn, wanted, TURN_ACCELERATION * TICK_SECONDS);
  if (turn === 0) {
    return { ...tank, turn };
  }
  const next = { ...tank, turn, yaw: wrapped(tank.yaw + turn * TICK_SECONDS) };
  const [x, z] = [Math.cos(next.yaw) * NUDGE_METRES, -Math.sin(next.yaw) * NUDGE_METRES];
  // To its right and left, then back and ahead.
  const nudges = [
    [0, 0],
    [x, z],
    [-x, -z],
    [-z, x],
    [z, -x],
  ] as const;
  const [freeX, freeZ] = nudges.find(([nudgeX, nudgeZ]) => site.allows(tank, shifted(next, nudgeX, nudgeZ))) ?? [];
  return freeX === undefined || freeZ === undefined ? { ...tank, turn: 0 } : shifted(next, freeX, freeZ);
}

function drive(site: Site, tank: TankState, forward: number): TankState {
  const speed = tank.isGrounded ? speedAfter(tank, forward) : tank.speed;
  if (speed === 0) {
    return { ...tank, speed };
  }
  const [aheadX, , aheadZ] = directionOf(tank.yaw, 0);
  const metres = speed * Math.cos(tank.pitch) * TICK_SECONDS;
  const ahead = shifted({ ...tank, speed }, aheadX * metres, aheadZ * metres);
  if (site.allows(tank, ahead)) {
    return ahead;
  }
  // Along a wall a tank slides on, as fast as its tracks still push it that way.
  const slowed = (share: number): number =>
    Math.sign(speed) * Math.min(Math.abs(speed), TANK_TRAITS[tank.kind].speed * share);
  const slides = [
    shifted({ ...tank, speed: slowed(Math.abs(aheadX)) }, aheadX * metres, 0),
    shifted({ ...tank, speed: slowed(Math.abs(aheadZ)) }, 0, aheadZ * metres),
  ];
  const isFasterAlongX = Math.abs(aheadX) > Math.abs(aheadZ);
  const byProgress = isFasterAlongX ? slides : slides.toReversed();
  return byProgress.find((slide) => site.allows(tank, slide)) ?? { ...tank, speed: 0 };
}

function speedAfter({ kind, speed, pitch }: TankState, forward: number): number {
  const traits = TANK_TRAITS[kind];
  const uphill = Math.max(0, Math.sin(pitch) * Math.sign(forward));
  const wanted = forward * (forward > 0 ? traits.speed : traits.reverseSpeed) * (1 - LOST_UPHILL * uphill);
  const isSpeedingUp = Math.abs(wanted) > Math.abs(speed) && wanted * speed >= 0;
  return approach(speed, wanted, (isSpeedingUp ? traits.acceleration : BRAKING) * TICK_SECONDS);
}

/** Lets the ground hold the tank up, or the tank fall to it. */
function settled(world: VoxelWorld, tank: TankState): TankState {
  const rest = restOf(world, tank);
  const height = tank.place[1];
  const sprung = height + (rest.height - height) * SPRING_SHARE;
  const speed = Math.min(FALL_SPEED_LIMIT, tank.fall + GRAVITY * TICK_SECONDS);
  const next = Math.max(sprung, height - speed * TICK_SECONDS);
  return {
    ...tank,
    place: [tank.place[0], next, tank.place[2]],
    fall: Math.max(0, (height - next) / TICK_SECONDS),
    pitch: tank.pitch + (rest.pitch - tank.pitch) * LEAN_SHARE,
    roll: tank.roll + (rest.roll - tank.roll) * LEAN_SHARE,
    isGrounded: next - rest.height < GRIP_METRES,
  };
}

/** Turns the turret and lifts the gun towards what the driver looks at. */
function aimed(tank: TankState, aim: TankOrders["aim"]): TankState {
  if (aim === null) {
    return tank;
  }
  const { turretRate, gunRate, gunReach } = TANK_TRAITS[tank.kind];
  const wanted = lookAlong(turnedIn(tank, directionOf(aim.yaw, aim.pitch)));
  const yaw = tank.turretYaw + shortestTurn(tank.turretYaw, wanted.yaw);
  const pitch = Math.min(gunReach.up, Math.max(gunReach.down, wanted.pitch));
  return {
    ...tank,
    turretYaw: wrapped(approach(tank.turretYaw, yaw, turretRate * TICK_SECONDS)),
    gunPitch: approach(tank.gunPitch, pitch, gunRate * TICK_SECONDS),
  };
}

function shifted(tank: TankState, x: number, z: number): TankState {
  const place: Position = [tank.place[0] + x, tank.place[1], tank.place[2] + z];
  return { ...tank, place };
}

function approach(value: number, wanted: number, step: number): number {
  const missing = wanted - value;
  return Math.abs(missing) <= step ? wanted : value + Math.sign(missing) * step;
}

function rounded(tank: TankState): TankState {
  const [x, y, z] = tank.place;
  return {
    ...tank,
    place: [Math.fround(x), Math.fround(y), Math.fround(z)],
    yaw: Math.fround(tank.yaw),
    pitch: Math.fround(tank.pitch),
    roll: Math.fround(tank.roll),
    speed: Math.fround(tank.speed),
    turn: Math.fround(tank.turn),
    fall: Math.fround(tank.fall),
    turretYaw: Math.fround(tank.turretYaw),
    gunPitch: Math.fround(tank.gunPitch),
  };
}
