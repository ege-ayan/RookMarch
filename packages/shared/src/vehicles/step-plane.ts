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
import type { PlaneOrders, PlaneState } from "./plane.ts";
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

/** How an aircraft goes down with nobody at the stick. */
const FALLING = { pitch: -0.95, climb: 0.5, roll: 2.2 } as const;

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
  const turned = orders.aim === null ? fallen(plane) : steered(plane, allowedHeading(plane, orders.aim), orders.roll);
  const speed = speedAfter(turned, orders);
  const [x, y, z] = directionOf(turned.yaw, turned.pitch);
  const metres = speed * TICK_SECONDS;
  const guns = stepFirearm(ARSENAL[wing], plane.guns, orders.guns);
  const bombs =
    rack === null ? { state: plane.bombs, hasFired: false } : stepFirearm(ARSENAL[rack], plane.bombs, orders.bombs);
  const next = rounded({
    ...turned,
    speed,
    place: plus(turned.place, [x * metres, y * metres, z * metres]),
    guns: guns.state,
    bombs: bombs.state,
    fuel: Math.max(0, plane.fuel - 1),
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

function steered(plane: PlaneState, { yaw, pitch }: Heading, roll: number): PlaneState {
  const { agility, rollSeconds } = planeTraits(plane);
  const most = turnRate(plane.speed) * agility;
  // A steep aircraft needs less of a turn to point another way.
  const mostTurn = most / Math.max(0.35, Math.cos(plane.pitch));
  const turn = approach(plane.turn, within(shortestTurn(plane.yaw, yaw) * EAGERNESS, mostTurn), TURN_ACCELERATION);
  const climb = approach(plane.climb, within((pitch - plane.pitch) * EAGERNESS, most), TURN_ACCELERATION);
  const bank = (turn / mostTurn) * BANK;
  const mostSpin = (Math.PI * 2) / rollSeconds;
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

function fallen(plane: PlaneState): PlaneState {
  const pitch = Math.max(FALLING.pitch, plane.pitch - FALLING.climb * TICK_SECONDS);
  return { ...plane, turn: 0, climb: 0, spin: 0, pitch, roll: wrapped(plane.roll + FALLING.roll * TICK_SECONDS) };
}

function speedAfter(plane: PlaneState, { throttle }: PlaneOrders): number {
  const { speed, pitch, fuel } = plane;
  const { limits, enginePower } = planeTraits(plane);
  const pulled = speed - Math.sin(pitch) * PULL_OF_GRAVITY * TICK_SECONDS;
  const wanted = fuel === 0 ? limits.least : speedAt(plane, throttle);
  const isGliding = fuel === 0 || (pulled > wanted && throttle >= 0);
  return Math.min(limits.most, Math.max(limits.least, approach(pulled, wanted, isGliding ? DRAG : enginePower)));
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
