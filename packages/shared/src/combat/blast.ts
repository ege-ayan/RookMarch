import { firstObstacle } from "../maps/landscape.ts";
import type { Position } from "../movement/collision.ts";
import { CROUCHED, PLAYER_HALF_WIDTH, STANDING } from "../movement/player.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import type { Blast } from "./firearm.ts";
import type { Target } from "./hit-boxes.ts";

/** What a blast takes from someone. Whoever is wholly behind blocks is safe. */
export function blastDamage(world: VoxelWorld, blast: Blast, from: Position, target: Target): number {
  const [x, y, z] = target.feet;
  const { size = 1, isCrouched } = target;
  const { height, eyes } = isCrouched ? CROUCHED : STANDING;
  const nearest: Position = [x, Math.min(y + height * size, Math.max(y, from[1])), z];
  const metres = Math.hypot(nearest[0] - from[0], nearest[1] - from[1], nearest[2] - from[2]);
  const share = 1 - Math.max(0, metres - PLAYER_HALF_WIDTH * size) / blast.metres;
  if (share <= 0) {
    return 0;
  }
  const isReached = [eyes, height / 2, 0.2].some(
    (above) => firstObstacle(world, from, [x, y + above * size, z]) === null,
  );
  return isReached ? blast.damage * share : 0;
}
