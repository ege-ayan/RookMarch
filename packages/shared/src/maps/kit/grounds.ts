import type { Material } from "#/world/material.ts";
import type { BlockBox, VoxelWorld } from "#/world/voxel-world.ts";

import { hangLamp, raiseLampPost } from "../buildings.ts";
import type { FlatPlace } from "../game-map.ts";
import { BLOCKS } from "../layout.ts";
import { type Front, type Lot, type Plot, plotOf } from "./plot.ts";
import { type Prop, placeProp } from "./props.ts";

/** Metres east, blocks up from the level of the place, and metres south. */
export type Spot = readonly [east: number, up: number, south: number];

/** Where something is laid out: its north-western corner, in metres, and the level it is counted from, in blocks. */
export type Origin = { x: number; z: number; level: number };

export function boxFrom({ x, z, level }: Origin, from: Spot, to: Spot): BlockBox {
  const blockAt = ([east, up, south]: Spot): readonly [number, number, number] => {
    return [(x + east) * BLOCKS, level + up, (z + south) * BLOCKS];
  };
  return { from: blockAt(from), to: blockAt(to) };
}

/** Builds in coordinates that are counted from a corner, so that a place can be drawn on paper first. */
export class Grounds {
  readonly world: VoxelWorld;
  readonly #origin: Origin;

  constructor(world: VoxelWorld, origin: Origin) {
    this.world = world;
    this.#origin = origin;
  }

  /** The same place, with heights counted from so many blocks further up. */
  raised(up: number): Grounds {
    return new Grounds(this.world, { ...this.#origin, level: this.#origin.level + up });
  }

  fill(from: Spot, to: Spot, material: Material): void {
    this.world.fill(boxFrom(this.#origin, from, to), material);
  }

  /** One column of a single block's width. */
  post([east, up, south]: Spot, height: number, material: Material): void {
    this.fill([east, up, south], [east + 0.5, up + height, south + 0.5], material);
  }

  plot([east, south, width, depth]: Lot, front: Front): Plot {
    return plotOf(this.world, [this.#origin.x + east, this.#origin.z + south, width, depth], front);
  }

  prop(prop: Prop, at: FlatPlace, front?: Front): void {
    const [x, z] = this.columnAt(at);
    placeProp(this.world, { prop, x, z, ...(front === undefined ? {} : { front }) });
  }

  lamp(spot: Spot): void {
    hangLamp(this.world, boxFrom(this.#origin, spot, spot).from);
  }

  lampPost(at: FlatPlace): void {
    const [x, z] = this.columnAt(at);
    raiseLampPost(this.world, { x, z }, this.world.groundAt(x, z));
  }

  /** On the wall that `wall` leads to from the ladder. */
  ladder(spot: Spot, wall: readonly [-1 | 0 | 1, -1 | 0 | 1], height: number): void {
    const [x, bottom, z] = boxFrom(this.#origin, spot, spot).from;
    this.world.addLadder({ x, z, wall, bottom, top: bottom + height });
  }

  /** In blocks. */
  columnAt([east, south]: FlatPlace): readonly [x: number, z: number] {
    const [x, , z] = boxFrom(this.#origin, [east, 0, south], [east, 0, south]).from;
    return [x, z];
  }
}
