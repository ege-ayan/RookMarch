import type { NightPlan } from "@rookmarch/shared/maps/game-map";
import type { Position } from "@rookmarch/shared/movement/collision";
import { BLOCK_METRES, WORLD_BLOCKS } from "@rookmarch/shared/world/dimensions";
import { Material } from "@rookmarch/shared/world/material";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { Color } from "three";

import type { Light } from "../scene/night/night-light.ts";

const LAMPLIGHT = new Color("#ffc46a");
const REACH_METRES = 10;
/** Those further away are hidden by the haze. */
const SEEN_METRES = 75;

/** All lamps of a map that still burn. What breaks one puts it out for good. */
export class Lamps {
  readonly #world: VoxelWorld;
  readonly #blocks: readonly Position[];

  constructor(world: VoxelWorld, { area }: NightPlan) {
    this.#world = world;
    const [fromX, fromZ] = [area.x / BLOCK_METRES, area.z / BLOCK_METRES];
    const blocks: Position[] = [];
    for (let x = fromX; x < fromX + area.width / BLOCK_METRES; x += 1) {
      for (let z = fromZ; z < fromZ + area.depth / BLOCK_METRES; z += 1) {
        for (let y = 0; y < WORLD_BLOCKS.y; y += 1) {
          if (world.materialAt(x, y, z) === Material.lamp) {
            blocks.push([x, y, z]);
          }
        }
      }
    }
    this.#blocks = blocks;
  }

  /** The light of those that matter to someone's eyes and of `others`, the nearest first. */
  lights(eyes: Position, others: readonly Light[]): Light[] {
    const burning = this.#blocks
      .filter(([x, y, z]) => this.#world.materialAt(x, y, z) === Material.lamp)
      .map(([x, y, z]): Light => {
        const place: Position = [(x + 0.5) * BLOCK_METRES, (y + 0.5) * BLOCK_METRES, (z + 0.5) * BLOCK_METRES];
        return { place, metres: REACH_METRES, color: LAMPLIGHT };
      });
    return [...burning, ...others]
      .map((light) => {
        const [x, y, z] = light.place;
        return { light, metres: Math.hypot(x - eyes[0], y - eyes[1], z - eyes[2]) };
      })
      .filter(({ metres }) => metres < SEEN_METRES)
      .toSorted((one, other) => one.metres - other.metres)
      .map(({ light }) => light);
  }
}
