import { CHUNK_BLOCKS, chunkPlaceOf, WORLD_BLOCKS, WORLD_CHUNKS } from "@rookmarch/shared/world/dimensions";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import { Heights, reliefAt } from "./relief.ts";

/** So many tiles are drawn in a frame at most. */
const TILES_PER_FRAME = 10;

/** The world from above, a pixel for every block. Where the world changes, it follows tile by tile. */
export class Terrain {
  readonly picture = document.createElement("canvas");
  readonly #world: VoxelWorld;
  readonly #heights: Heights;
  readonly #context: CanvasRenderingContext2D | null;
  /** The tiles that do not look like the world yet. */
  readonly #stale = new Set<number>();
  #isDrawn = false;

  constructor(world: VoxelWorld) {
    this.#world = world;
    this.#heights = new Heights(world);
    this.picture.width = WORLD_BLOCKS.x;
    this.picture.height = WORLD_BLOCKS.z;
    this.#context = this.picture.getContext("2d");
  }

  /** The world has become another one, of which there is no picture yet. */
  forget(): void {
    this.#isDrawn = false;
    this.#stale.clear();
    this.#heights.forgetAll();
  }

  /** Takes a picture of the world as it was built. What has changed since is drawn over it. */
  show(pixels: Uint8ClampedArray<ArrayBuffer>): void {
    this.#context?.putImageData(new ImageData(pixels, WORLD_BLOCKS.x), 0, 0);
    this.#isDrawn = true;
  }

  /** The world has changed in these chunks. */
  spoil(chunks: Iterable<number>): void {
    for (const chunk of chunks) {
      const [x, , z] = chunkPlaceOf(chunk);
      this.#stale.add(x + z * WORLD_CHUNKS.x);
    }
  }

  /** Call once a frame. */
  refresh(): void {
    if (!this.#isDrawn) {
      return;
    }
    for (const tile of Array.from(this.#stale).slice(0, TILES_PER_FRAME)) {
      this.#stale.delete(tile);
      this.#draw(tile % WORLD_CHUNKS.x, Math.floor(tile / WORLD_CHUNKS.x));
    }
  }

  #draw(chunkX: number, chunkZ: number): void {
    const image = new ImageData(CHUNK_BLOCKS, CHUNK_BLOCKS);
    const [west, north] = [chunkX * CHUNK_BLOCKS, chunkZ * CHUNK_BLOCKS];
    this.#heights.forget(west, north, CHUNK_BLOCKS);
    for (let pixel = 0; pixel < CHUNK_BLOCKS * CHUNK_BLOCKS; pixel += 1) {
      const [x, z] = [west + (pixel % CHUNK_BLOCKS), north + Math.floor(pixel / CHUNK_BLOCKS)];
      image.data.set([...reliefAt(this.#world, this.#heights, [x, z]), 255], pixel * 4);
    }
    this.#context?.putImageData(image, west, north);
  }
}
