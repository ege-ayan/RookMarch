import type { VoxelWorld } from "../world/voxel-world.ts";
import { isFree, type Position } from "./collision.ts";
import { CROUCHED, PLAYER_HALF_WIDTH, type PlayerState, STANDING } from "./player.ts";

/** Metres. */
export type HullSize = { halfWidth: number; halfLength: number; height: number };

/** The room that a vehicle takes up. `place` is the middle of its underside, and `tankId` null for no tank. */
export type Hull = { tankId: number | null; place: Position; yaw: number; size: HullSize };

/** Every tank takes up the same room, whatever it looks like. */
export const HULL: HullSize = { halfWidth: 1.4, halfLength: 2.9, height: 2.5 };
/** Of an aircraft on the ground. People can walk under its wings. */
export const FUSELAGE: HullSize = { halfWidth: 0.6, halfLength: 4.2, height: 2 };

/** How far a body is moved out of a hull in one tick. More would look like a jump. */
const PUSH_METRES = 0.2;

/** A place as measured from the middle of a hull that points along -z. */
export function alongHull({ place, yaw }: Pick<Hull, "place" | "yaw">, x: number, z: number): [x: number, z: number] {
  const [awayX, awayZ] = [x - place[0], z - place[2]];
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  return [awayX * cos - awayZ * sin, awayX * sin + awayZ * cos];
}

/** Moves a player who stands in a hull towards its nearest side, unless a wall is there. */
export function keptOut(world: VoxelWorld, state: PlayerState, hulls: readonly Hull[]): PlayerState {
  return hulls.reduce((kept, hull) => pushedOut(world, kept, hull), state);
}

function pushedOut(world: VoxelWorld, state: PlayerState, hull: Hull): PlayerState {
  const [x, y, z] = state.feet;
  const { height } = state.isCrouched ? CROUCHED : STANDING;
  if (y >= hull.place[1] + hull.size.height || y + height <= hull.place[1]) {
    return state;
  }
  const [across, along] = alongHull(hull, x, z);
  const missingAcross = hull.size.halfWidth + PLAYER_HALF_WIDTH - Math.abs(across);
  const missingAlong = hull.size.halfLength + PLAYER_HALF_WIDTH - Math.abs(along);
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

function awayFrom(offset: number): number {
  return offset < 0 ? -1 : 1;
}
