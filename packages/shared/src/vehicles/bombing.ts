import { ARSENAL } from "../combat/arsenal.ts";
import { flown } from "../combat/bullet.ts";
import { firstObstacle } from "../maps/landscape.ts";
import type { Position } from "../movement/collision.ts";
import { placeBetween } from "../world/raycast.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import type { PlaneState } from "./plane.ts";
import { planeTraits } from "./plane-traits.ts";
import { droppedBomb } from "./vehicle-fire.ts";

/** Where a bomb would strike if it was dropped now, or null when it would burst in the air or there is none. */
export function bombStrike(world: VoxelWorld, plane: PlaneState): Position | null {
  const { bombs } = planeTraits(plane);
  if (bombs === null) {
    return null;
  }
  let bomb = droppedBomb(plane, bombs);
  for (let tick = 0; tick < ARSENAL[bombs].lifetimeTicks; tick += 1) {
    const next = flown(bomb);
    const ground = firstObstacle(world, bomb.position, next.position);
    if (ground !== null) {
      return placeBetween(bomb.position, next.position, ground.share);
    }
    bomb = next;
  }
  return null;
}
