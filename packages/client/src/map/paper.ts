import { COLUMN_METRES, landColumn } from "@rookmarch/shared/maps/landscape";
import { BLOCK_METRES, WORLD_BLOCKS, WORLD_METRES } from "@rookmarch/shared/world/dimensions";
import { Material } from "@rookmarch/shared/world/material";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import { colorOf } from "../scene/chunks/block-textures.ts";
import { Heights, litBy, reliefAt } from "./relief.ts";

type Pixels = Uint8ClampedArray<ArrayBuffer>;

/** The pictures that the map of a battle is drawn on, before anything has broken. */
export type Paper = {
  /** The world of blocks, a pixel for each of its columns. */
  terrain: Pixels;
  /** The land around it, where nobody can walk. */
  around: Pixels;
};

/** So far around the world of blocks the land is drawn, in metres. Beyond that there is only the colour of the ground. */
export const AROUND_METRES = 320;
/** What one pixel of that picture stands for. */
export const AROUND_STEP = 2;
export const AROUND_PIXELS = {
  width: (WORLD_METRES.x + AROUND_METRES * 2) / AROUND_STEP,
  height: (WORLD_METRES.z + AROUND_METRES * 2) / AROUND_STEP,
} as const;

type Color = readonly [red: number, green: number, blue: number];

/** Takes half a second, so it is done where the map is built. */
export function paperOf(world: VoxelWorld): Paper {
  const heights = new Heights(world, world.tops());
  return {
    terrain: painted(WORLD_BLOCKS.x, WORLD_BLOCKS.z, (x, z) => reliefAt(world, heights, [x, z])),
    around: painted(AROUND_PIXELS.width, AROUND_PIXELS.height, (x, z) => landAt(world, metresAt(x), metresAt(z))),
  };
}

function painted(width: number, height: number, colorAt: (x: number, y: number) => Color): Pixels {
  const pixels = new Uint8ClampedArray(width * height * 4).fill(255);
  for (let pixel = 0; pixel < width * height; pixel += 1) {
    const [red, green, blue] = colorAt(pixel % width, Math.floor(pixel / width));
    pixels[pixel * 4] = red;
    pixels[pixel * 4 + 1] = green;
    pixels[pixel * 4 + 2] = blue;
  }
  return pixels;
}

function landAt(world: VoxelWorld, x: number, z: number): Color {
  const { isWood } = landColumn(world, Math.floor(x / COLUMN_METRES), Math.floor(z / COLUMN_METRES));
  const ground = groundAt(world, x, z);
  const rise = ground - groundAt(world, x - BLOCK_METRES, z - BLOCK_METRES);
  return litBy(colorOf(isWood ? Material.foliage : world.surface), ground, rise);
}

function groundAt(world: VoxelWorld, x: number, z: number): number {
  return world.groundAt(x / BLOCK_METRES, z / BLOCK_METRES);
}

function metresAt(pixel: number): number {
  return (pixel + 0.5) * AROUND_STEP - AROUND_METRES;
}
