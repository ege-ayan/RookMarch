import { Material } from "#/world/material.ts";
import type { BlockBox, VoxelWorld } from "#/world/voxel-world.ts";

import { hangLamp, raiseLampPost } from "../buildings.ts";
import type { FlatPlace } from "../game-map.ts";
import type { Cover } from "../groundwork.ts";
import { type Front, type Lot, type Plot, plotOf } from "../kit/plot.ts";
import { type Prop, placeProp } from "../kit/props.ts";
import { BLOCKS } from "../layout.ts";
import { scatter } from "../terrain.ts";

/** The north-western corner of the walled village, in metres. All its places are counted from there. */
export const CORNER = { x: 208, z: 112 } as const;
/** So many metres square. */
export const SIDE = 96;
/** The level that it stands on, in blocks. */
export const LEVEL = 40;

/** Metres east, blocks up from the level of the village, and metres south. */
export type Spot = readonly [east: number, up: number, south: number];

export function inWorld([east, south]: FlatPlace): FlatPlace {
  return [CORNER.x + east, CORNER.z + south];
}

export function boxBetween(from: Spot, to: Spot): BlockBox {
  return { from: blockAt(from), to: blockAt(to) };
}

function blockAt([east, up, south]: Spot): readonly [number, number, number] {
  return [(CORNER.x + east) * BLOCKS, LEVEL + up, (CORNER.z + south) * BLOCKS];
}

/** Builds in the coordinates of the village. */
export class Village {
  readonly world: VoxelWorld;

  constructor(world: VoxelWorld) {
    this.world = world;
  }

  fill(from: Spot, to: Spot, material: Material): void {
    this.world.fill(boxBetween(from, to), material);
  }

  /** One column of a single block's width. */
  post([east, up, south]: Spot, height: number, material: Material): void {
    this.fill([east, up, south], [east + 0.5, up + height, south + 0.5], material);
  }

  plot([east, south, width, depth]: Lot, front: Front): Plot {
    const [x, z] = inWorld([east, south]);
    return plotOf(this.world, [x, z, width, depth], front);
  }

  prop(prop: Prop, [east, south]: FlatPlace, front?: Front): void {
    const [x, , z] = blockAt([east, 0, south]);
    placeProp(this.world, { prop, x, z, ...(front === undefined ? {} : { front }) });
  }

  lamp(spot: Spot): void {
    hangLamp(this.world, blockAt(spot));
  }

  lampPost([east, south]: FlatPlace): void {
    const [x, , z] = blockAt([east, 0, south]);
    raiseLampPost(this.world, { x, z }, this.world.groundAt(x, z));
  }

  /** On the wall that `wall` leads to from the ladder. */
  ladder([east, up, south]: Spot, wall: readonly [-1 | 0 | 1, -1 | 0 | 1], height: number): void {
    const [x, bottom, z] = blockAt([east, up, south]);
    this.world.addLadder({ x, z, wall, bottom, top: bottom + height });
  }
}

export const cobbles: Cover = (x, z) => (scatter(x >> 1, z >> 1) % 9 === 0 ? Material.gravel : Material.stone);
export const gravel: Cover = (x, z) => (scatter(x >> 2, z >> 2) % 6 === 0 ? Material.soil : Material.gravel);
export const mud: Cover = (x, z) => (scatter(x >> 2, z >> 1) % 4 === 0 ? Material.soil : Material.mud);
export const earth: Cover = (x, z) => (scatter(x >> 2, z >> 2) % 5 === 0 ? Material.grass : Material.soil);
