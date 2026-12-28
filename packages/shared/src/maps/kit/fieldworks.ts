import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import type { FlatPlace } from "../game-map.ts";
import { BLOCKS } from "../layout.ts";
import { scatter } from "../terrain.ts";
import { stations } from "./along.ts";
import type { Plot } from "./plot.ts";
import type { SitePlan } from "./site-plan.ts";

/** What soldiers dig and pour. Trenches themselves are cut out of the land by `sculpt.ts`. */

const BUNKER = { wall: 2, inside: 5, roof: 2 } as const;

/** Concrete with slits to the front and to both sides, and a door in the back. At least 14 blocks wide and 12 deep. */
export function pourBunker(plot: Plot, cover: Material): void {
  const { width, depth } = plot;
  const { wall, inside, roof } = BUNKER;
  plot.fill([0, 0, 0], [width, inside + roof + 6, depth + 2], Material.air);
  plot.fill([0, -3, 0], [width, inside + roof, depth], Material.concrete);
  plot.fill([wall, 0, wall], [width - wall, inside, depth - wall], Material.air);
  plot.fill([wall + 1, 2, 0], [width - wall - 1, 4, wall], Material.air);
  for (const along of [0, width - wall]) {
    plot.fill([along, 2, wall + 1], [along + wall, 4, depth - wall - 2], Material.air);
  }
  const door = Math.floor(width / 2) - 2;
  plot.fill([door, 0, depth - wall], [door + 4, inside, depth], Material.air);
  plot.fill([1, inside + roof, 1], [width - 1, inside + roof + 1, depth - 1], cover);
  plot.fill([wall, 0, wall], [wall + 2, 2, wall + 1], Material.wood);
  // Earth is heaped against its sides.
  for (const [from, to] of [
    [-2, 0],
    [width, width + 2],
  ] as const) {
    plot.fill([from, 0, 2], [to, 2, depth - 1], cover);
  }
}

/** Sandbags along a line on the edge of a trench or around a post, open here and there to climb out. */
export function lineWithBags(
  world: VoxelWorld,
  places: readonly FlatPlace[],
  material: Material = Material.sandbag,
): void {
  for (const { x, z } of stations(places, 0.5)) {
    const [blockX, blockZ] = [Math.floor(x * BLOCKS), Math.floor(z * BLOCKS)];
    const luck = scatter(blockX >> 2, blockZ >> 2) % 7;
    if (luck > 1) {
      const ground = world.groundAt(blockX, blockZ);
      world.fill(
        { from: [blockX, ground, blockZ], to: [blockX + 1, ground + (luck === 2 ? 2 : 1), blockZ + 1] },
        material,
      );
    }
  }
}

/** A roof of logs and earth over a piece of a trench, to hide from aircraft. In metres. */
export function roofTrench(world: VoxelWorld, plan: SitePlan, [x, z]: FlatPlace, cover: Material): void {
  const [fromX, fromZ] = [Math.floor((x - 2.5) * BLOCKS), Math.floor((z - 2.5) * BLOCKS)];
  const top = Math.max(world.groundAt(fromX, fromZ), world.groundAt(fromX + 9, fromZ + 9)) + 2;
  world.fill({ from: [fromX, top, fromZ], to: [fromX + 10, top + 1, fromZ + 10] }, Material.wood);
  world.fill({ from: [fromX + 1, top + 1, fromZ + 1], to: [fromX + 9, top + 2, fromZ + 9] }, cover);
  for (const [cornerX, cornerZ] of [
    [fromX, fromZ],
    [fromX + 9, fromZ],
    [fromX, fromZ + 9],
    [fromX + 9, fromZ + 9],
  ] as const) {
    const ground = world.groundAt(cornerX, cornerZ);
    world.fill({ from: [cornerX, ground, cornerZ], to: [cornerX + 1, top, cornerZ + 1] }, Material.wood);
  }
  plan.takeAround([x, z], 4);
}

/** Heaps of whatever the shells threw there, low enough to walk over. */
export function heapAlong(world: VoxelWorld, places: Iterable<FlatPlace>, material: Material): void {
  for (const [x, z] of places) {
    const [middleX, middleZ] = [Math.floor(x * BLOCKS), Math.floor(z * BLOCKS)];
    const reach = 2 + (scatter(middleX, middleZ) % 3);
    for (let south = -reach; south <= reach; south += 1) {
      const half = Math.round(Math.sqrt(reach ** 2 - south ** 2));
      for (let east = -half; east <= half; east += 1) {
        const rise = Math.min(2, reach - Math.floor(Math.hypot(east, south)));
        const ground = world.groundAt(middleX + east, middleZ + south);
        world.fill(
          {
            from: [middleX + east, ground, middleZ + south],
            to: [middleX + east + 1, ground + rise, middleZ + south + 1],
          },
          material,
        );
      }
    }
  }
}
