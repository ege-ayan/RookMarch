import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import type { FlatPlace } from "../game-map.ts";
import { BLOCKS } from "../layout.ts";
import { scatter } from "../terrain.ts";
import type { SitePlan } from "./site-plan.ts";
import type { Grow } from "./trees.ts";

/** What stands along a line: walls, fences, hedges, lamps and rows of trees. Lines are in metres. */

type Station = { x: number; z: number; ahead: FlatPlace };

/** Places on a line, always so many metres from one to the next. */
export function* stations(places: readonly FlatPlace[], every: number): Generator<Station> {
  let rest = 0;
  for (const [index, to] of places.entries()) {
    const from = places[index - 1];
    if (from !== undefined) {
      const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
      const ahead: FlatPlace = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
      let gone = rest;
      while (gone < length) {
        yield { x: from[0] + ahead[0] * gone, z: from[1] + ahead[1] * gone, ahead };
        gone += every;
      }
      rest = gone - length;
    }
  }
}

export const Fence = {
  stoneWall: 0,
  brickWall: 1,
  boards: 2,
  pickets: 3,
  hedge: 4,
  iron: 5,
  rails: 6,
  wire: 7,
} as const;
export type Fence = (typeof Fence)[keyof typeof Fence];

type FenceLook = {
  material: Material;
  height: number;
  thick: number;
  /** Something higher stands in it after so many blocks. */
  post?: { every: number; height: number; material: Material };
  /** What runs from post to post, half a metre over the ground. */
  rail?: Material;
  /** Of a hundred pieces, how many are gone or lower. */
  gaps: number;
};

/** All in blocks. */
const FENCES: Readonly<Record<Fence, FenceLook>> = {
  [Fence.stoneWall]: { material: Material.stone, height: 2, thick: 1, gaps: 12 },
  [Fence.brickWall]: {
    material: Material.brick,
    height: 4,
    thick: 1,
    post: { every: 8, height: 5, material: Material.stone },
    gaps: 14,
  },
  [Fence.boards]: { material: Material.wood, height: 4, thick: 1, gaps: 18 },
  [Fence.pickets]: {
    material: Material.wood,
    height: 1,
    thick: 1,
    post: { every: 2, height: 2, material: Material.wood },
    gaps: 16,
  },
  [Fence.hedge]: { material: Material.foliage, height: 3, thick: 2, gaps: 8 },
  [Fence.iron]: {
    material: Material.stone,
    height: 1,
    thick: 1,
    post: { every: 2, height: 4, material: Material.metal },
    gaps: 14,
  },
  [Fence.rails]: {
    material: Material.air,
    height: 0,
    thick: 1,
    post: { every: 5, height: 3, material: Material.wood },
    rail: Material.wood,
    gaps: 0,
  },
  [Fence.wire]: {
    material: Material.air,
    height: 0,
    thick: 1,
    post: { every: 4, height: 2, material: Material.wood },
    rail: Material.rust,
    gaps: 10,
  },
};

/** Runs a fence along a line, and leaves it open for 2 metres around each opening. */
export function fenceAlong(
  world: VoxelWorld,
  places: readonly FlatPlace[],
  fence: Fence,
  openings: readonly FlatPlace[] = [],
): void {
  let count = 0;
  for (const [x, z] of blocksAlong(places)) {
    const isOpen = openings.some((opening) => Math.hypot(opening[0] - x / BLOCKS, opening[1] - z / BLOCKS) < 2);
    count += 1;
    if (!isOpen) {
      setFence(world, [x, z], FENCES[fence], count);
    }
  }
}

/** Every column of blocks under a line, once. */
function* blocksAlong(places: readonly FlatPlace[]): Generator<FlatPlace> {
  let last: FlatPlace = [-1, -1];
  for (const { x, z } of stations(places, 0.25)) {
    const block: FlatPlace = [Math.floor(x * BLOCKS), Math.floor(z * BLOCKS)];
    if (block[0] !== last[0] || block[1] !== last[1]) {
      last = block;
      yield block;
    }
  }
}

function setFence(world: VoxelWorld, [x, z]: FlatPlace, look: FenceLook, count: number): void {
  const { material, height, thick, post, rail, gaps } = look;
  const isGone = scatter(x >> 2, z >> 2) % 100 < gaps;
  const ground = world.groundAt(x, z);
  const top = ground + (isGone ? Math.max(0, height - 2) : height);
  world.fill({ from: [x, ground, z], to: [x + thick, top, z + thick] }, material);
  if (isGone) {
    return;
  }
  if (rail !== undefined) {
    world.fill({ from: [x, ground + 1, z], to: [x + 1, ground + 2, z + 1] }, rail);
  }
  if (post !== undefined && count % post.every === 0) {
    world.fill({ from: [x, ground, z], to: [x + 1, ground + post.height, z + 1] }, post.material);
  }
}

/** On both sides of a road, or on the one where `aside` is given only once. */
export function* beside(
  places: readonly FlatPlace[],
  every: number,
  ...asides: readonly number[]
): Generator<FlatPlace> {
  for (const { x, z, ahead } of stations(places, every)) {
    for (const aside of asides) {
      yield [x - ahead[1] * aside, z + ahead[0] * aside];
    }
  }
}

/** Trees of one kind at all places where nothing else is. */
export function plantAt(world: VoxelWorld, places: Iterable<FlatPlace>, grow: Grow, plan?: SitePlan): void {
  for (const [x, z] of places) {
    if (plan === undefined || plan.isFree(x, z, 1)) {
      grow(world, Math.floor(x * BLOCKS), Math.floor(z * BLOCKS));
    }
  }
}

/** Lamps on posts of cast iron, as cities have them. */
export function lightAt(world: VoxelWorld, places: Iterable<FlatPlace>, plan?: SitePlan): void {
  for (const [x, z] of places) {
    if (plan === undefined || plan.isFree(x, z)) {
      const [blockX, blockZ] = [Math.floor(x * BLOCKS), Math.floor(z * BLOCKS)];
      const ground = world.groundAt(blockX, blockZ);
      const post = (from: number, to: number, material: Material): void => {
        world.fill({ from: [blockX, ground + from, blockZ], to: [blockX + 1, ground + to, blockZ + 1] }, material);
      };
      post(0, 7, Material.metal);
      post(7, 8, Material.lamp);
      post(8, 9, Material.metal);
    }
  }
}

/** Poles for the telegraph. Some lean on nothing but their stump. */
export function raisePoles(world: VoxelWorld, places: Iterable<FlatPlace>, plan?: SitePlan): void {
  for (const [x, z] of places) {
    if (plan === undefined || plan.isFree(x, z)) {
      const [blockX, blockZ] = [Math.floor(x * BLOCKS), Math.floor(z * BLOCKS)];
      const ground = world.groundAt(blockX, blockZ);
      const height = scatter(blockX, blockZ) % 6 === 0 ? 5 : 14;
      world.fill({ from: [blockX, ground, blockZ], to: [blockX + 1, ground + height, blockZ + 1] }, Material.wood);
      if (height > 5) {
        world.fill(
          { from: [blockX - 2, ground + 11, blockZ], to: [blockX + 3, ground + 12, blockZ + 1] },
          Material.wood,
        );
        for (const arm of [-2, 2]) {
          world.fill(
            { from: [blockX + arm, ground + 12, blockZ], to: [blockX + arm + 1, ground + 13, blockZ + 1] },
            Material.whitewash,
          );
        }
      }
    }
  }
}
