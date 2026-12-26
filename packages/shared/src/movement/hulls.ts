import { TICKS_PER_SECOND } from "../rules.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import { directionOf } from "./angles.ts";
import { type Body, isFree, type Position } from "./collision.ts";
import { CROUCHED, PLAYER_HALF_WIDTH, type PlayerState, STANDING } from "./player.ts";

/** Metres. */
export type HullSize = { halfWidth: number; halfLength: number; height: number };

/**
 * The room that a vehicle takes up. `place` is the middle of its underside, and `tankId` null for no tank.
 * `decks` are the boxes that people bump into and stand on, all of them upwards from `place`.
 */
export type Hull = {
  tankId: number | null;
  place: Position;
  yaw: number;
  pitch: number;
  roll: number;
  /** Metres per second, forwards, and radians per second, to the left. */
  speed: number;
  turn: number;
  size: HullSize;
  decks: readonly HullSize[];
};

/** Every tank takes up the same room, whatever it looks like. */
export const HULL: HullSize = { halfWidth: 1.4, halfLength: 2.9, height: 2.5 };
/** The body of a tank and its turret, which counts as facing ahead. */
export const TANK_DECKS: readonly HullSize[] = [
  { halfWidth: 1.4, halfLength: 2.8, height: 1.7 },
  { halfWidth: 0.9, halfLength: 1.1, height: 2.55 },
];
/** Of an aircraft on the ground. People can walk under its wings. */
export const FUSELAGE: HullSize = { halfWidth: 0.6, halfLength: 4.2, height: 2 };

/** How far a body is moved out of a hull in one tick. More would look like a jump. */
const PUSH_METRES = 0.2;
/** Feet this little below a deck still stand on it. */
const DECK_TOLERANCE = 0.05;

const TICK_SECONDS = 1 / TICKS_PER_SECOND;

/** A place as measured from the middle of a hull that points along -z. */
export function alongHull({ place, yaw }: Pick<Hull, "place" | "yaw">, x: number, z: number): [x: number, z: number] {
  const [awayX, awayZ] = [x - place[0], z - place[2]];
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  return [awayX * cos - awayZ * sin, awayX * sin + awayZ * cos];
}

/** A hull that goes on as it does now for a few ticks. */
export function hullAfter(hull: Hull, ticks: number): Hull {
  if (ticks === 0 || (hull.speed === 0 && hull.turn === 0)) {
    return hull;
  }
  const seconds = ticks * TICK_SECONDS;
  const [x, y, z] = hull.place;
  const [aheadX, , aheadZ] = directionOf(hull.yaw, 0);
  const metres = hull.speed * seconds;
  return { ...hull, place: [x + aheadX * metres, y, z + aheadZ * metres], yaw: hull.yaw + hull.turn * seconds };
}

/** The highest deck under someone that is no more than `reach` above their feet. */
export type Deck = { hull: Hull; height: number };

export function deckUnder(hulls: readonly Hull[], [x, y, z]: Position, reach: number): Deck | null {
  let highest: Deck | null = null;
  for (const hull of hulls) {
    const [across, along] = alongHull(hull, x, z);
    for (const deck of hull.decks) {
      const height = topOf(hull, deck, across, along);
      if (
        isOver(deck, across, along) &&
        height <= y + reach &&
        height > (highest?.height ?? Number.NEGATIVE_INFINITY)
      ) {
        highest = { hull, height };
      }
    }
  }
  return highest;
}

/** How fast a hull moves at a place on it, in metres per second. */
export function motionAt({ place, yaw, speed, turn }: Hull, [x, , z]: Position): [x: number, z: number] {
  const [aheadX, , aheadZ] = directionOf(yaw, 0);
  return [aheadX * speed + turn * (z - place[2]), aheadZ * speed - turn * (x - place[0])];
}

/** Whether a body is in any of the hulls, and not just on top of it. */
export function isInHull(hulls: readonly Hull[], { feet: [x, y, z], height }: Body): boolean {
  return hulls.some((hull) => {
    const [across, along] = alongHull(hull, x, z);
    return hull.decks.some(
      (deck) =>
        isOver(deck, across, along) &&
        y < topOf(hull, deck, across, along) - DECK_TOLERANCE &&
        y + height > hull.place[1],
    );
  });
}

/** Moves a player who stands in a hull towards its nearest side, unless a wall is there. */
export function keptOut(world: VoxelWorld, state: PlayerState, hulls: readonly Hull[]): PlayerState {
  return hulls.reduce(
    (kept, hull) => hull.decks.reduce((pushed, deck) => pushedOut(world, pushed, hull, deck), kept),
    state,
  );
}

function pushedOut(world: VoxelWorld, state: PlayerState, hull: Hull, deck: HullSize): PlayerState {
  const [x, y, z] = state.feet;
  const { height } = state.isCrouched ? CROUCHED : STANDING;
  const [across, along] = alongHull(hull, x, z);
  if (y >= topOf(hull, deck, across, along) - DECK_TOLERANCE || y + height <= hull.place[1]) {
    return state;
  }
  const missingAcross = deck.halfWidth + PLAYER_HALF_WIDTH - Math.abs(across);
  const missingAlong = deck.halfLength + PLAYER_HALF_WIDTH - Math.abs(along);
  if (missingAcross <= 0 || missingAlong <= 0) {
    return state;
  }
  const isAside = missingAcross < missingAlong;
  const outAcross = isAside ? awayFrom(across) : 0;
  const outAlong = isAside ? 0 : awayFrom(along);
  const [sin, cos] = [Math.sin(hull.yaw), Math.cos(hull.yaw)];
  const [outX, outZ] = [outAcross * cos + outAlong * sin, outAlong * cos - outAcross * sin];
  const push = Math.min(PUSH_METRES, isAside ? missingAcross : missingAlong);
  const feet: Position = [Math.fround(x + outX * push), y, Math.fround(z + outZ * push)];
  if (!isFree(world, { feet, halfWidth: PLAYER_HALF_WIDTH, height })) {
    return state;
  }
  // Whoever walks against the hull slides along it.
  const against = Math.min(0, state.velocity[0] * outX + state.velocity[2] * outZ);
  const velocity: Position = [
    Math.fround(state.velocity[0] - outX * against),
    state.velocity[1],
    Math.fround(state.velocity[2] - outZ * against),
  ];
  return { ...state, feet, velocity };
}

/** Whether someone in the middle of a player's width there would touch the box from above. */
function isOver({ halfWidth, halfLength }: HullSize, across: number, along: number): boolean {
  return Math.abs(across) < halfWidth + PLAYER_HALF_WIDTH && Math.abs(along) < halfLength + PLAYER_HALF_WIDTH;
}

/** The top of a box at a place on a hull that may lean. */
function topOf({ place, pitch, roll }: Hull, { height }: HullSize, across: number, along: number): number {
  return place[1] + height + across * Math.tan(roll) - along * Math.tan(pitch);
}

function awayFrom(offset: number): number {
  return offset < 0 ? -1 : 1;
}
