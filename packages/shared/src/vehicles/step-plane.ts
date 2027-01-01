import { ARSENAL } from "../combat/arsenal.ts";
import { stepFirearm } from "../combat/firearm.ts";
import { firstObstacle } from "../maps/landscape.ts";
import { directionOf, shortestTurn, wrapped } from "../movement/angles.ts";
import type { Position } from "../movement/collision.ts";
import { type Hull, isInHull } from "../movement/hulls.ts";
import { TICKS_PER_SECOND } from "../rules.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import { allowedHeading, type Heading } from "./airspace.ts";
import { plus, turnedOut } from "./attitude.ts";
import { NO_PILOT, type PlaneOrders, type PlaneState } from "./plane.ts";
import { PlanePart, powerShare, pullOf } from "./plane-faults.ts";
import type { PlaneType } from "./plane-kinds.ts";
import { planeTraits } from "./plane-traits.ts";
import { turnRate } from "./turn-rate.ts";

const TICK_SECONDS = 1 / TICKS_PER_SECOND;

/** Metres per second, per second: what a dive adds, or a climb takes. */
const PULL_OF_GRAVITY = 9;
/** What the air takes from an aircraft that is faster than its engine would make it. Less throttle brakes harder. */
const DRAG = 3;

/** How eagerly the nose follows the aim: radians per second for each radian that is missing. */
const EAGERNESS = 3;
/** Radians per second, per second. */
const TURN_ACCELERATION = 4.5;

/** Radians that the wings lean in the tightest turn. */
const BANK = 1.15;
/**
 * Seconds until an aircraft rolls as quickly as it can. It slows down for as long before its wings are where they
 * belong, or it would swing past.
 */
const ROLL_EASE = 0.25;

/** What is left of the turning of an aircraft with a broken wing, or without its tail. */
const GRIP = { wing: 0.5, tail: 0.4 } as const;
/** What a broken wing does by itself: radians per second that it turns, and radians that it leans. */
const WING_PULL = { turn: 0.28, lean: 0.55 } as const;

/** How an aircraft goes down with nobody at the stick. */
const FALLING = { pitch: -0.95, climb: 0.5, roll: 2.2 } as const;
/** The same while the pilot of a lost one still holds on to it, which leaves them time to jump. */
const SINKING = { pitch: -0.6, climb: 0.18, roll: 1.2 } as const;
/** Radians per second, per second, until it rolls like that. */
const SPIN_UP = 6;

/** What hits something first: the nose, the wing tips, or the belly. Metres from the middle. */
const EDGES: readonly Position[] = [
  [0, 0, -4.4],
  [-5, 0, -0.6],
  [5, 0, -0.6],
  [0, -0.9, 0],
];

/** So thin is the edge of an aircraft that runs into a vehicle, in metres. */
const EDGE_BODY = { halfWidth: 0, height: 0.1 } as const;

/**
 * Plays one tick of an aircraft in the air, above the hulls of what stands on the ground. The same arguments always give the same result, rounded to
 * 32 bits so that it stays the same when it is sent.
 */
export function stepPlane(
  world: VoxelWorld,
  plane: PlaneState,
  orders: PlaneOrders,
  hulls: readonly Hull[] = [],
): { plane: PlaneState; hasFired: boolean; hasBombed: boolean; hasCrashed: boolean } {
  const { guns: wing, bombs: rack } = planeTraits(plane);
  const turned = turnedBy(plane, orders);
  const { throttle, guns: trigger, bombs: release } = plane.isLost ? NO_PILOT : orders;
  const speed = speedAfter(turned, throttle);
  const [x, y, z] = directionOf(turned.yaw, turned.pitch);
  const metres = speed * TICK_SECONDS;
  const guns = stepFirearm(ARSENAL[wing], plane.guns, trigger);
  const bombs =
    rack === null ? { state: plane.bombs, hasFired: false } : stepFirearm(ARSENAL[rack], plane.bombs, release);
  const next = rounded({
    ...turned,
    speed,
    place: plus(turned.place, [x * metres, y * metres, z * metres]),
    guns: guns.state,
    bombs: bombs.state,
    fuel: Math.max(0, plane.fuel - 1),
    oil: plane.faults[PlanePart.engine] ? Math.max(0, plane.oil - 1) : plane.oil,
  });
  return {
    plane: next,
    hasFired: guns.hasFired,
    hasBombed: bombs.hasFired,
    hasCrashed: EDGES.some((edge) => {
      const [from, to] = [edgeOf(plane, edge), edgeOf(next, edge)];
      return firstObstacle(world, from, to) !== null || isInHull(hulls, { feet: to, ...EDGE_BODY });
    }),
  };
}

function edgeOf(plane: PlaneState, edge: Position): Position {
  return plus(plane.place, turnedOut(plane, edge));
}

function turnedBy(plane: PlaneState, { aim, roll }: PlaneOrders): PlaneState {
  if (aim === null) {
    return fallen(plane, FALLING);
  }
  return plane.isLost ? fallen(plane, SINKING) : steered(plane, allowedHeading(plane, aim), roll);
}

function steered(plane: PlaneState, { yaw, pitch }: Heading, roll: number): PlaneState {
  const { agility, rollSeconds } = planeTraits(plane);
  const pull = pullOf(plane);
  const wingGrip = pull === 0 ? 1 : GRIP.wing;
  const most = turnRate(plane.speed) * agility * wingGrip * (plane.faults[PlanePart.tail] ? GRIP.tail : 1);
  // A steep aircraft needs less of a turn to point another way.
  const mostTurn = most / Math.max(0.35, Math.cos(plane.pitch));
  const steering = within(shortestTurn(plane.yaw, yaw) * EAGERNESS, mostTurn);
  const turn = approach(plane.turn, steering + pull * WING_PULL.turn, TURN_ACCELERATION);
  const climb = approach(plane.climb, within((pitch - plane.pitch) * EAGERNESS, most), TURN_ACCELERATION);
  const bank = within(turn / mostTurn, 1) * BANK + pull * WING_PULL.lean;
  const mostSpin = ((Math.PI * 2) / rollSeconds) * wingGrip;
  // The short way to where the wings belong also finishes a roll that is more than half done.
  const wanted = roll === 0 ? within(shortestTurn(plane.roll, bank) / ROLL_EASE, mostSpin) : -roll * mostSpin;
  const spin = approach(plane.spin, wanted, mostSpin / ROLL_EASE);
  return {
    ...plane,
    turn,
    climb,
    spin,
    yaw: wrapped(plane.yaw + turn * TICK_SECONDS),
    pitch: plane.pitch + climb * TICK_SECONDS,
    roll: wrapped(plane.roll + spin * TICK_SECONDS),
  };
}

/** It goes on rolling the way that it rolls already. */
function fallen(
  plane: PlaneState,
  { pitch: steepest, climb: rate, roll }: typeof FALLING | typeof SINKING,
): PlaneState {
  const pitch = approach(plane.pitch, steepest, rate);
  const spin = approach(plane.spin, plane.spin < 0 ? -roll : roll, SPIN_UP);
  return { ...plane, turn: 0, climb: 0, spin, pitch, roll: wrapped(plane.roll + spin * TICK_SECONDS) };
}

function speedAfter(plane: PlaneState, throttle: number): number {
  const { speed, pitch } = plane;
  const power = powerShare(plane);
  const { limits, enginePower } = planeTraits(plane);
  const pulled = speed - Math.sin(pitch) * PULL_OF_GRAVITY * TICK_SECONDS;
  const wanted = limits.least + (speedAt(plane, throttle) - limits.least) * power;
  const isGliding = power === 0 || (pulled > wanted && throttle >= 0);
  return Math.min(
    limits.most,
    Math.max(limits.least, approach(pulled, wanted, isGliding ? DRAG : Math.max(DRAG, enginePower * power))),
  );
}

function speedAt(type: PlaneType, throttle: number): number {
  const { slow, cruise, fast } = planeTraits(type).speed;
  if (throttle === 0) {
    return cruise;
  }
  return throttle > 0 ? fast : slow;
}

/** Changes a value towards the wanted one, by at most `rate` a second. */
function approach(value: number, wanted: number, rate: number): number {
  return value + within(wanted - value, rate * TICK_SECONDS);
}

function within(value: number, most: number): number {
  return Math.min(most, Math.max(-most, value));
}

function rounded(plane: PlaneState): PlaneState {
  const [x, y, z] = plane.place;
  return {
    ...plane,
    place: [Math.fround(x), Math.fround(y), Math.fround(z)],
    yaw: Math.fround(plane.yaw),
    pitch: Math.fround(plane.pitch),
    roll: Math.fround(plane.roll),
    speed: Math.fround(plane.speed),
    turn: Math.fround(plane.turn),
    climb: Math.fround(plane.climb),
    spin: Math.fround(plane.spin),
  };
}
