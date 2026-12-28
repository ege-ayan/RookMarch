import type { VoxelWorld } from "#/world/voxel-world.ts";

import type { FlatPlace } from "../game-map.ts";
import { BLOCKS } from "../layout.ts";
import { Front } from "./plot.ts";
import { type Prop, placeProp, reachOf } from "./props.ts";
import { type SitePlan, type Strewn, strewn } from "./site-plan.ts";
import type { Grow } from "./trees.ts";

/** Puts things all over a piece of ground, wherever nothing else is. */

/** Trees of the kinds given. Whichever is named more often grows more often. */
export function growAll(world: VoxelWorld, plan: SitePlan, where: Strewn, kinds: readonly Grow[], room = 1): void {
  for (const [x, z, luck] of strewn(where)) {
    const grow = kinds[luck % kinds.length];
    if (grow !== undefined && plan.isFree(x, z, room)) {
      grow(world, Math.floor(x * BLOCKS), Math.floor(z * BLOCKS));
    }
  }
}

export function strewProps(world: VoxelWorld, plan: SitePlan, where: Strewn, kinds: readonly Prop[]): void {
  for (const [x, z, luck] of strewn(where)) {
    const prop = kinds[luck % kinds.length];
    if (prop !== undefined && plan.isFree(x, z, reachOf(prop) + 1)) {
      placeProp(world, {
        prop,
        x: x * BLOCKS,
        z: z * BLOCKS,
        front: (luck >>> 8) % 2 === 0 ? Front.north : Front.east,
      });
      plan.takeAround([x, z], reachOf(prop) + 1);
    }
  }
}

export type Placed = readonly [prop: Prop, x: number, z: number, front?: Front];

/** Each where somebody wanted it, in metres. */
export function placeAll(world: VoxelWorld, plan: Pick<SitePlan, "takeAround">, placed: readonly Placed[]): void {
  for (const [prop, x, z, front = Front.north] of placed) {
    placeProp(world, { prop, x: x * BLOCKS, z: z * BLOCKS, front });
    plan.takeAround([x, z], reachOf(prop) + 1);
  }
}

/** Keeps the ground around places free on which somebody has to stand, or a tank to fight. */
export function keepFree(plan: SitePlan, places: readonly FlatPlace[], reach: number): void {
  for (const place of places) {
    plan.takeAround(place, reach);
  }
}
