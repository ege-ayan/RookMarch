import { CHUNK_BLOCKS, WORLD_BLOCKS, WORLD_CHUNKS } from "@rookmarch/shared/world/dimensions";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import { reliefAt } from "./relief.ts";

const TILES = WORLD_CHUNKS.x * WORLD_CHUNKS.z;
/** Tiles that are drawn in a frame: many until all have been, and then one, for what has been blown up since. */
const PER_FRAME = { first: 8, later: 1 } as const;

/** The world from above, a pixel for every block. It follows the world, tile by tile. */
export class Terrain {
  readonly picture = document.createElement("canvas");
  readonly #world: VoxelWorld;
  readonly #context: CanvasRenderingContext2D | null;
  /** How many tiles have been drawn since the world became another one. */
  #drawn = 0;

  constructor(world: VoxelWorld) {
    this.#world = world;
    this.picture.width = WORLD_BLOCKS.x;
    this.picture.height = WORLD_BLOCKS.z;
    this.#context = this.picture.getContext("2d");
  }

  /** The world has become another one. */
  forget(): void {
    this.#drawn = 0;
    this.#context?.clearRect(0, 0, WORLD_BLOCKS.x, WORLD_BLOCKS.z);
  }

  /** Call once a frame. */
  refresh(): void {
    const tiles = this.#drawn < TILES ? PER_FRAME.first : PER_FRAME.later;
    for (let count = 0; count < tiles; count += 1) {
      const tile = this.#drawn % TILES;
      this.#draw(tile % WORLD_CHUNKS.x, Math.floor(tile / WORLD_CHUNKS.x));
      this.#drawn += 1;
    }
  }

  #draw(chunkX: number, chunkZ: number): void {
    const image = new ImageData(CHUNK_BLOCKS, CHUNK_BLOCKS);
    const [west, north] = [chunkX * CHUNK_BLOCKS, chunkZ * CHUNK_BLOCKS];
    for (let pixel = 0; pixel < CHUNK_BLOCKS * CHUNK_BLOCKS; pixel += 1) {
      const [x, z] = [west + (pixel % CHUNK_BLOCKS), north + Math.floor(pixel / CHUNK_BLOCKS)];
      image.data.set([...reliefAt(this.#world, x, z), 255], pixel * 4);
    }
    this.#context?.putImageData(image, west, north);
  }
}
