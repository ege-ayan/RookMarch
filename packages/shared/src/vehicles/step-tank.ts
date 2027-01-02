import { ARSENAL } from "../combat/arsenal.ts";
import { type FirearmState, stepFirearm, type Trigger } from "../combat/firearm.ts";
import { resistanceOf } from "../destruction/shatter.ts";
import { directionOf, lookAlong, shortestTurn, wrapped } from "../movement/angles.ts";
import type { Position } from "../movement/collision.ts";
import type { Hull } from "../movement/hulls.ts";
import { TICKS_PER_SECOND } from "../rules.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import { turnedIn } from "./attitude.ts";
import { type Engine, STOCK_ENGINE } from "./engine.ts";
import { crushedOnWay, obstruction, overlaps, restOf } from "./footprint.ts";
import type { TankOrders, TankState } from "./tank.ts";
import { FAULTY_SHARE, mended, TankFault } from "./tank-faults.ts";
import { TankKind } from "./tank-kinds.ts";
import { type TankTraits, tankTraits } from "./tank-traits.ts";

const TICK_SECONDS = 1 / TICKS_PER_SECOND;

/** Metres per second, per second. */
const BRAKING = 9;
const GRAVITY = 14;
const FALL_SPEED_LIMIT = 40;
/** The share of its speed that a tank would lose going straight up. */
const LOST_UPHILL = 0.9;

/** Radians per second of a Sherman, standing and at full speed. */
const TURN_RATE = { standing: 0.95, driving: 0.7 } as const;
/** Radians per second, per second. */
const TURN_ACCELERATION = 3.2;
/** From this speed on a car turns as well as it can, in metres per second. */
const ROLLING_SPEED = 5;
/** A tank against a wall may move this far to be able to turn. */
const NUDGE_METRES = 0.06;

/** What each broken block takes from the square of the speed, times its resistance. The heavier the tank, the less. */
const CRUSHING_LOSS: Readonly<Record<TankKind, number>> = {
  [TankKind.medium]: 0.42,
  [TankKind.heavy]: 0.26,
  [TankKind.flak]: 0.48,
  // It breaks nothing in the first place.
  [TankKind.car]: 0,
};
/** Nothing that breaks slows a tank down further than to this, in metres per second. */
const CRUSHING_SPEED = 1.6;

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
  engine: Engine = STOCK_ENGINE,
): { tank: TankState; hasFired: boolean } {
  const site = new Site(world, others, engine);
  const canDrive = tank.faults[TankFault.tracks] === 0;
  const driven = drive(site, turned(site, tank, canDrive ? orders.right : 0), canDrive ? orders.forward : 0);
  const { state: gun, hasFired } = worked(tank, orders.trigger);
  const next = aimed(settled(world, driven), orders.aim, engine);
  return { tank: rounded({ ...next, gun, faults: mended(tank.faults) }), hasFired };
}

/** Lets the crew serve the gun. With one of them wounded it takes twice as long to load. */
function worked({ gun, faults, ...type }: TankState, trigger: Trigger): { state: FirearmState; hasFired: boolean } {
  const { gun: weapon } = tankTraits(type);
  if (weapon === null) {
    return { state: gun, hasFired: false };
  }
  if (gun.reloadTicks > 0 && faults[TankFault.crew] % 2 === 1) {
    return { state: gun, hasFired: false };
  }
  const fire = trigger.fire && faults[TankFault.gun] === 0;
  return stepFirearm(ARSENAL[weapon], gun, { ...trigger, fire });
}

function traitsOf(tank: TankState, engine: Engine): TankTraits {
  return { ...tankTraits(tank), ...engine };
}

/** How fast a tank may go, forwards. */
function topSpeed(tank: TankState, engine: Engine): number {
  return traitsOf(tank, engine).speed * (tank.faults[TankFault.engine] > 0 ? FAULTY_SHARE.engine : 1);
}

/** Knows where a tank may go, and how well. */
class Site {
  readonly engine: Engine;
  readonly #world: VoxelWorld;
  readonly #others: readonly Hull[];

  constructor(world: VoxelWorld, others: readonly Hull[], engine: Engine) {
    this.engine = engine;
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

  /** What is left of the speed of a tank that breaks through something on its way. */
  speedThrough(from: TankState, to: TankState): number {
    const pace = Math.abs(to.speed);
    if (pace <= CRUSHING_SPEED) {
      return to.speed;
    }
    const weight = crushedOnWay(this.#world, from, to).reduce((sum, { material }) => sum + resistanceOf(material), 0);
    const left = Math.sqrt(Math.max(CRUSHING_SPEED ** 2, pace ** 2 - weight * CRUSHING_LOSS[to.kind]));
    return Math.sign(to.speed) * left;
  }
}

function isLeaving(from: TankState, to: TankState, other: Hull): boolean {
  const distanceOf = ({ place }: TankState): number => Math.hypot(place[0] - other.place[0], place[2] - other.place[2]);
  return overlaps(from, other) && distanceOf(to) >= distanceOf(from);
}

function turned(site: Site, tank: TankState, right: number): TankState {
  const { speed, agility } = traitsOf(tank, site.engine);
  const haste = Math.min(1, Math.abs(tank.speed) / speed);
  const rate = agility * (TURN_RATE.standing + (TURN_RATE.driving - TURN_RATE.standing) * haste);
  const wanted = tank.isGrounded ? -right * rate * grip(tank) : 0;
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

/** How well something turns at the speed that it has. Tracks turn on the spot, but wheels have to roll. */
function grip({ kind, speed }: TankState): number {
  return kind === TankKind.car ? Math.max(-1, Math.min(1, speed / ROLLING_SPEED)) : 1;
}

function drive(site: Site, tank: TankState, forward: number): TankState {
  const speed = tank.isGrounded ? speedAfter(tank, forward, site.engine) : tank.speed;
  if (speed === 0) {
    return { ...tank, speed };
  }
  const [aheadX, , aheadZ] = directionOf(tank.yaw, 0);
  const metres = speed * Math.cos(tank.pitch) * TICK_SECONDS;
  const ahead = shifted({ ...tank, speed }, aheadX * metres, aheadZ * metres);
  if (site.allows(tank, ahead)) {
    return { ...ahead, speed: site.speedThrough(tank, ahead) };
  }
  // Along a wall a tank slides on, as fast as its tracks still push it that way.
  const slowed = (share: number): number =>
    Math.sign(speed) * Math.min(Math.abs(speed), topSpeed(tank, site.engine) * share);
  const slides = [
    shifted({ ...tank, speed: slowed(Math.abs(aheadX)) }, aheadX * metres, 0),
    shifted({ ...tank, speed: slowed(Math.abs(aheadZ)) }, 0, aheadZ * metres),
  ];
  const isFasterAlongX = Math.abs(aheadX) > Math.abs(aheadZ);
  const byProgress = isFasterAlongX ? slides : slides.toReversed();
  return byProgress.find((slide) => site.allows(tank, slide)) ?? { ...tank, speed: 0 };
}

function speedAfter(tank: TankState, forward: number, engine: Engine): number {
  const { speed, pitch } = tank;
  const traits = traitsOf(tank, engine);
  const uphill = Math.max(0, Math.sin(pitch) * Math.sign(forward));
  const top = forward > 0 ? topSpeed(tank, engine) : traits.reverseSpeed;
  const wanted = forward * top * (1 - LOST_UPHILL * uphill);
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
function aimed(tank: TankState, aim: TankOrders["aim"], engine: Engine): TankState {
  if (aim === null) {
    return tank;
  }
  const { turretRate, gunRate, gunReach } = traitsOf(tank, engine);
  const share = tank.faults[TankFault.turret] > 0 ? FAULTY_SHARE.turret : 1;
  const wanted = lookAlong(turnedIn(tank, directionOf(aim.yaw, aim.pitch)));
  const yaw = tank.turretYaw + shortestTurn(tank.turretYaw, wanted.yaw);
  const pitch = Math.min(gunReach.up, Math.max(gunReach.down, wanted.pitch));
  return {
    ...tank,
    turretYaw: wrapped(approach(tank.turretYaw, yaw, turretRate * share * TICK_SECONDS)),
    gunPitch: approach(tank.gunPitch, pitch, gunRate * share * TICK_SECONDS),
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
