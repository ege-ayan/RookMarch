import { WORLD_BLOCKS } from "@rookmarch/shared/world/dimensions";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import { colorOf } from "../scene/chunks/block-textures.ts";

/** How much lighter or darker the ground gets with every block that it rises. */
const LIGHT = { perBlock: 0.022, slope: 0.09, level: 41, most: 1.2 } as const;
const STEEPEST = 3;
/** Whatever is so many blocks further north-west and higher than that throws its shadow, which makes houses stand out. */
const SHADOW_BLOCKS = [2, 5] as const;
const SHADE = 0.66;
/** Colours as bright as snow are toned down to this, or a roof could not be brighter than the ground. */
const BRIGHTEST = 196;

/** How high the columns of a world are. Each is looked at once, as its neighbours ask for it too. */
export class Heights {
  readonly #world: VoxelWorld;
  /** 0 stands for one that has not been looked at. No column is that low. */
  readonly #known: Uint8Array;

  /** `known` is what has been looked at already, as `VoxelWorld.tops` tells it. */
  constructor(world: VoxelWorld, known = new Uint8Array(WORLD_BLOCKS.x * WORLD_BLOCKS.z)) {
    this.#world = world;
    this.#known = known;
  }

  topAt(x: number, z: number): number {
    const column = x + z * WORLD_BLOCKS.x;
    const known = this.#known[column] ?? 0;
    if (known > 0) {
      return known;
    }
    const top = this.#world.topAt(x, z);
    this.#known[column] = top;
    return top;
  }

  /** The world has become another one. */
  forgetAll(): void {
    this.#known.fill(0);
  }

  /** Something has changed in this square. */
  forget(west: number, north: number, blocks: number): void {
    for (let z = north; z < north + blocks; z += 1) {
      const start = west + z * WORLD_BLOCKS.x;
      this.#known.fill(0, start, start + blocks);
    }
  }
}

/** What a column of blocks looks like from straight above, lit from the north-west, in shares of 255. */
export function reliefAt(
  world: VoxelWorld,
  heights: Heights,
  [x, z]: readonly [x: number, z: number],
): [red: number, green: number, blue: number] {
  const top = heights.topAt(x, z);
  const northWest = x === 0 || z === 0 ? top : heights.topAt(x - 1, z - 1);
  const isInShadow = SHADOW_BLOCKS.some(
    (away) => x >= away && z >= away && heights.topAt(x - away, z - away) - top > away,
  );
  const color = tonedDown(colorOf(world.materialAt(x, top - 1, z)), isInShadow ? SHADE : 1);
  return litBy(color, top, top - northWest);
}

function tonedDown(
  color: readonly [red: number, green: number, blue: number],
  shade: number,
): [number, number, number] {
  const share = Math.min(1, BRIGHTEST / Math.max(...color)) * shade;
  return [color[0] * share, color[1] * share, color[2] * share];
}

/** A colour at a height, on ground that rises so much towards the south-east. Both are in blocks. */
export function litBy(
  [red, green, blue]: readonly [red: number, green: number, blue: number],
  top: number,
  rise: number,
): [red: number, green: number, blue: number] {
  const slope = Math.max(-STEEPEST, Math.min(STEEPEST, rise)) * LIGHT.slope;
  const light = Math.min(LIGHT.most, 1 + (top - LIGHT.level) * LIGHT.perBlock) + slope;
  return [Math.min(255, red * light), Math.min(255, green * light), Math.min(255, blue * light)];
}
