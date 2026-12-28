import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { BLOCKS } from "../layout.ts";
import { scatter } from "../terrain.ts";
import { Fence, fenceAlong } from "./along.ts";
import { buildHouse, type HouseLook, State } from "./house.ts";
import type { Rect } from "./lines.ts";
import { Front, plotOf } from "./plot.ts";
import { Prop, placeProp } from "./props.ts";
import type { SitePlan } from "./site-plan.ts";
import { type Grow, growOak } from "./trees.ts";

/** A house with a yard behind it, as they stand along a country road. */
export type Homestead = {
  /** Its north-western corner, in metres. The house takes 12 by 9 of them, the yard 20 by 22 with it. */
  at: readonly [x: number, z: number];
  front: Front;
  look: Omit<HouseLook, "state">;
  state?: State;
  fence?: Fence;
  fruit?: Grow;
};

const LAND = { wide: 20, deep: 22 } as const;
const HOUSE = { wide: 12, deep: 9 } as const;

/** Of the whole homestead, in metres. */
export function landOf({ at: [x, z], front }: Pick<Homestead, "at" | "front">): Rect {
  const isTurned = front === Front.east || front === Front.west;
  return isTurned ? [x, z, LAND.deep, LAND.wide] : [x, z, LAND.wide, LAND.deep];
}

/** A place in the yard: metres to the right along its front, and back from it. */
function inYard({ at: [x, z], front }: Homestead, along: number, back: number): readonly [number, number] {
  const { wide, deep } = LAND;
  switch (front) {
    case Front.north:
      return [x + along, z + back];
    case Front.east:
      return [x + deep - back, z + along];
    case Front.south:
      return [x + wide - along, z + deep - back];
    case Front.west:
      return [x + back, z + wide - along];
  }
}

export function buildHomestead(world: VoxelWorld, plan: SitePlan, home: Homestead): void {
  const { front, look, state = State.whole, fence = Fence.pickets, fruit = growOak } = home;
  plan.take(landOf(home));
  const place = (along: number, back: number) => inYard(home, along, back);
  const corners = [place(0.25, 21.75), place(0.25, 1), place(19.75, 1), place(19.75, 21.75), place(0.25, 21.75)];
  fenceAlong(world, corners, fence, [place(17, 1), place(10, 21.75), place(0.25, 15), place(19.75, 13)]);
  buildHouse(plotOf(world, lotAt(home, [2, 2], HOUSE), front), { ...look, state });
  furnishYard(world, home);
  const [treeX, treeZ] = place(16, 17);
  fruit(world, Math.floor(treeX * BLOCKS), Math.floor(treeZ * BLOCKS));
}

function lotAt(home: Homestead, [along, back]: readonly [number, number], { wide, deep }: typeof HOUSE): Rect {
  const [one, other] = [inYard(home, along, back), inYard(home, along + wide, back + deep)];
  const [west, north] = [Math.min(one[0], other[0]), Math.min(one[1], other[1])];
  return [west, north, Math.abs(one[0] - other[0]), Math.abs(one[1] - other[1])];
}

/** A shed, and whatever else a farm needs. */
function furnishYard(world: VoxelWorld, home: Homestead): void {
  const luck = scatter(Math.floor(home.at[0]), Math.floor(home.at[1]));
  const sorts = [
    [Prop.haystack, Prop.woodpile, Prop.cart],
    [Prop.well, Prop.haystack, Prop.crates],
    [Prop.hayBale, Prop.cart, Prop.trough],
    [Prop.woodpile, Prop.well, Prop.haystack],
  ] as const;
  const [first, second, third] = sorts[luck % sorts.length] ?? sorts[0];
  for (const [prop, along, back] of [
    [first, 4, 18],
    [second, 10, 15],
    [third, 16.5, 8],
  ] as const) {
    const [x, z] = inYard(home, along, back);
    placeProp(world, { prop, x: x * BLOCKS, z: z * BLOCKS, front: home.front });
  }
}

/** Of a Russian village: logs, white frames and a roof of straw. */
export const IZBA: Homestead["look"] = {
  storeys: 1,
  walls: Material.wood,
  trim: Material.whitewash,
  roof: Material.hay,
};
export const WHITE_IZBA: Homestead["look"] = { ...IZBA, walls: Material.whitewash, trim: Material.wood };
