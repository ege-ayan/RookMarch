import { firstObstacle } from "@rookmarch/shared/maps/landscape";
import { directionOf } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { Viewpoint } from "../scene/world-view.ts";

export type Look = { yaw: number; pitch: number };

/**
 * How a vehicle is looked at from behind, in metres: from how far, over which height, how much must be
 * free around the eyes, and how far they may sink when they look up. Any lower, and they are in the vehicle.
 */
export type Following = { above: number; behind: number; room: number; sinks: number };

/** From the eyes to whatever is behind them, in metres. */
const CLEARANCE = 0.3;

/** The middle and the corners of what must be free around the eyes: to the right, and up. */
const CORNERS = [
  [0, 0],
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
] as const;

/** Looks over a vehicle from behind, and from nearer when there is something in the way. */
export function followingViewpoint(
  world: VoxelWorld,
  [x, y, z]: Position,
  look: Look,
  following: Following,
): Viewpoint {
  const back = directionOf(look.yaw, look.pitch);
  const above: Position = [x, y + following.above, z];
  const farthest = along(above, back, -following.behind);
  const eyes: Position = [farthest[0], Math.max(farthest[1], above[1] - following.sinks), farthest[2]];
  return { eyes: between(above, eyes, freeShare(world, [above, eyes], look.yaw, following.room)), ...look };
}

/** The share of the way to where the eyes belong until something would be in their way or fill their view. */
function freeShare(
  world: VoxelWorld,
  [from, to]: readonly [from: Position, to: Position],
  yaw: number,
  room: number,
): number {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const beyond = 1 + CLEARANCE / length;
  const shares = CORNERS.map(([side, up]) => {
    const aside: Position = [Math.cos(yaw) * side * room, up * room, -Math.sin(yaw) * side * room];
    const start = sum(from, aside);
    return firstObstacle(world, start, between(start, sum(to, aside), beyond))?.share ?? 1;
  });
  return Math.max(0, Math.min(...shares) * beyond - CLEARANCE / length);
}

function sum([x, y, z]: Position, other: Position): Position {
  return [x + other[0], y + other[1], z + other[2]];
}

function between([x, y, z]: Position, to: Position, share: number): Position {
  return [x + (to[0] - x) * share, y + (to[1] - y) * share, z + (to[2] - z) * share];
}

export function along([x, y, z]: Position, direction: Position, metres: number): Position {
  return [x + direction[0] * metres, y + direction[1] * metres, z + direction[2] * metres];
}
