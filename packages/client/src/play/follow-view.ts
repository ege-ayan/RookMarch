import { firstObstacle } from "@rookmarch/shared/maps/landscape";
import { directionOf } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { Viewpoint } from "../scene/world-view.ts";

export type Look = { yaw: number; pitch: number };

/**
 * How a vehicle is looked at from behind, in metres: from how far, over which height, and how much
 * must be free around the eyes.
 */
export type Following = { above: number; behind: number; room: number };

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
  return { eyes: along(above, back, -freeWay(world, above, { back, yaw: look.yaw }, following)), ...look };
}

/** How far the eyes can move back from `above` until something would be in their way or fill their view. */
function freeWay(
  world: VoxelWorld,
  above: Position,
  { back, yaw }: { back: Position; yaw: number },
  { behind, room }: Following,
): number {
  const length = behind + CLEARANCE;
  const shares = CORNERS.map(([side, up]) => {
    const start: Position = [
      above[0] + Math.cos(yaw) * side * room,
      above[1] + up * room,
      above[2] - Math.sin(yaw) * side * room,
    ];
    return firstObstacle(world, start, along(start, back, -length))?.share ?? 1;
  });
  return Math.max(0, Math.min(...shares) * length - CLEARANCE);
}

export function along([x, y, z]: Position, direction: Position, metres: number): Position {
  return [x + direction[0] * metres, y + direction[1] * metres, z + direction[2] * metres];
}
