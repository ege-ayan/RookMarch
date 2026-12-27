import { BLOCK_METRES } from "../world/dimensions.ts";
import { Material } from "../world/material.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import type { Position } from "./collision.ts";

/** As a share of the usual pace. */
const PACE = { wading: 0.6, dry: 1 } as const;

/** How fast anybody gets on whose feet are there: the living and the dead alike. */
export function paceAt(world: VoxelWorld, [x, y, z]: Position): number {
  const below = Math.round(y / BLOCK_METRES) - 1;
  const material = world.materialAt(Math.floor(x / BLOCK_METRES), below, Math.floor(z / BLOCK_METRES));
  return material === Material.water ? PACE.wading : PACE.dry;
}
