import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { BLOCKS } from "../layout.ts";
import type { Rect } from "./lines.ts";

export type BridgeLook = {
  /** What one drives on, what carries it and what keeps people from falling. */
  road: Material;
  walls: Material;
  /** Of the road, in blocks. What lies under it is at least 5 blocks lower where people go below. */
  level: number;
  /** From pier to pier, in metres. */
  every?: number;
  /** Lamps on its parapets. */
  isLit?: boolean;
};

/** A bridge over whatever lies there, along the longer side of a piece of the map, which is given in metres. */
export function buildBridge(world: VoxelWorld, [x, z, east, south]: Rect, look: BridgeLook): void {
  const { road, walls, level, every = 14, isLit = false } = look;
  const isAlongX = east > south;
  const [length, wide] = isAlongX ? [east * BLOCKS, south * BLOCKS] : [south * BLOCKS, east * BLOCKS];
  const [startX, startZ] = [x * BLOCKS, z * BLOCKS];
  /** Blocks along the bridge, up and across it. */
  const fill = (from: readonly [number, number, number], to: readonly [number, number, number], material: Material) => {
    const [fromX, fromZ, toX, toZ] = isAlongX ? [from[0], from[2], to[0], to[2]] : [from[2], from[0], to[2], to[0]];
    world.fill({ from: [startX + fromX, from[1], startZ + fromZ], to: [startX + toX, to[1], startZ + toZ] }, material);
  };
  fill([0, level, 0], [length, level + 7, wide], Material.air);
  fill([0, level - 2, 0], [length, level, wide], Material.concrete);
  fill([0, level - 1, 1], [length, level, wide - 1], road);
  for (const side of [0, wide - 1]) {
    fill([3, level, side], [length - 3, level + 2, side + 1], walls);
    for (let along = 8; isLit && along < length - 6; along += 20) {
      fill([along, level + 2, side], [along + 1, level + 6, side + 1], Material.metal);
      fill([along, level + 6, side], [along + 1, level + 7, side + 1], Material.lamp);
    }
  }
  const step = every * BLOCKS;
  const piers = Math.max(1, Math.round(length / step) - 1);
  for (let pier = 1; pier <= piers; pier += 1) {
    const along = Math.round((length * pier) / (piers + 1));
    fill([along - 2, 30, 1], [along + 2, level - 2, wide - 1], Material.core);
    fill([along - 3, level - 3, 0], [along + 3, level - 2, wide], walls);
  }
}
