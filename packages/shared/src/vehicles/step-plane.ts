import { stepFirearm } from "../combat/firearm.ts";
import { BOMB, WING_GUNS } from "../combat/mounted-arms.ts";
import { firstObstacle } from "../maps/landscape.ts";
import { directionOf, shortestTurn, wrapped } from "../movement/angles.ts";
import type { Position } from "../movement/collision.ts";
import { TICKS_PER_SECOND } from "../rules.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import { type Heading, safeHeading, widestBank } from "./airspace.ts";
import { plus, turnedOut } from "./attitude.ts";
import { CRUISE_SPEED, type PlaneOrders, type PlaneState } from "./plane.ts";
import { turnRate } from "./turn-rate.ts";

const TICK_SECONDS = 1 / TICKS_PER_SECOND;

/** Metres per second. */
const THROTTLED_SPEED = { slow: 35, fast: 62 } as const;
const SPEED_LIMITS = { least: 32, most: 72 } as const;
/** Metres per second, per second. */
const ENGINE_POWER = 9;
/** What a dive adds each second, or a climb takes. */
const PULL_OF_GRAVITY = 7;

/** How eagerly the nose follows the aim: radians per second for each radian that is missing. */
const EAGERNESS = 3;
/** Radians per second, per second. */
const TURN_ACCELERATION = 4.5;

/** Radians that the wings lean in the tightest turn. */
const BANK = 1.15;
/** How much of the way there they go in one tick. */
const BANK_SHARE = 0.12;

/** How an aircraft goes down with nobody at the stick. */
const FALLING = { pitch: -0.95, climb: 0.5, roll: 2.2 } as const;

/** What hits something first: the nose, the wing tips, or the belly. Metres from the middle. */
const EDGES: readonly Position[] = [
  [0, 0, -4.4],
  [-5, 0, -0.6],
  [5, 0, -0.6],
  [0, -0.9, 0],
];

/**
 * Plays one tick of an aircraft in the air. The same arguments always give the same result, rounded to
 * 32 bits so that it stays the same when it is sent.
 */
export function stepPlane(
  world: VoxelWorld,
  plane: PlaneState,
  orders: PlaneOrders,
): { plane: PlaneState; hasFired: boolean; hasBombed: boolean; hasCrashed: boolean } {
  const turned =
    orders.aim === null
      ? fallen(plane)
      : steered(plane, safeHeading(world, plane, orders.aim), widestBank(world, plane));
  const speed = speedAfter(turned, orders);
  const [x, y, z] = directionOf(turned.yaw, turned.pitch);
  const metres = speed * TICK_SECONDS;
  const guns = stepFirearm(WING_GUNS, plane.guns, orders.guns);
  const bombs = stepFirearm(BOMB, plane.bombs, orders.bombs);
  const next = rounded({
    ...turned,
    speed,
    place: plus(turned.place, [x * metres, y * metres, z * metres]),
    guns: guns.state,
    bombs: bombs.state,
  });
  return {
    plane: next,
    hasFired: guns.hasFired,
    hasBombed: bombs.hasFired,
    hasCrashed: EDGES.some((edge) => firstObstacle(world, edgeOf(plane, edge), edgeOf(next, edge)) !== null),
  };
}

function edgeOf(plane: PlaneState, edge: Position): Position {
  return plus(plane.place, turnedOut(plane, edge));
}

function steered(plane: PlaneState, { yaw, pitch }: Heading, widest: number): PlaneState {
  const most = turnRate(plane.speed);
  // A steep aircraft needs less of a turn to point another way.
  const mostTurn = most / Math.max(0.35, Math.cos(plane.pitch));
  const turn = approach(plane.turn, within(shortestTurn(plane.yaw, yaw) * EAGERNESS, mostTurn), TURN_ACCELERATION);
  const climb = approach(plane.climb, within((pitch - plane.pitch) * EAGERNESS, most), TURN_ACCELERATION);
  const bank = within((turn / mostTurn) * BANK, widest);
  return {
    ...plane,
    turn,
    climb,
    yaw: wrapped(plane.yaw + turn * TICK_SECONDS),
    pitch: plane.pitch + climb * TICK_SECONDS,
    roll: plane.roll + shortestTurn(plane.roll, bank) * BANK_SHARE,
  };
}

function fallen(plane: PlaneState): PlaneState {
  const pitch = Math.max(FALLING.pitch, plane.pitch - FALLING.climb * TICK_SECONDS);
  return { ...plane, turn: 0, climb: 0, pitch, roll: wrapped(plane.roll + FALLING.roll * TICK_SECONDS) };
}

function speedAfter({ speed, pitch }: PlaneState, { throttle }: PlaneOrders): number {
  const pulled = speed - Math.sin(pitch) * PULL_OF_GRAVITY * TICK_SECONDS;
  return Math.min(SPEED_LIMITS.most, Math.max(SPEED_LIMITS.least, approach(pulled, speedAt(throttle), ENGINE_POWER)));
}

function speedAt(throttle: number): number {
  if (throttle === 0) {
    return CRUISE_SPEED;
  }
  return throttle > 0 ? THROTTLED_SPEED.fast : THROTTLED_SPEED.slow;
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
  };
}
