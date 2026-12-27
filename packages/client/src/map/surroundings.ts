import { COLUMN_METRES, landColumn } from "@rookmarch/shared/maps/landscape";
import { BLOCK_METRES, WORLD_METRES } from "@rookmarch/shared/world/dimensions";
import { Material } from "@rookmarch/shared/world/material";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import { colorOf } from "../scene/chunks/block-textures.ts";
import { litBy } from "./relief.ts";

/** So far around the world of blocks the land is drawn, in metres. Beyond that there is only the colour of the ground. */
export const SURROUNDINGS_METRES = 320;
/** What one pixel of the picture stands for. */
export const SURROUNDINGS_STEP = 2;

const WIDTH = (WORLD_METRES.x + SURROUNDINGS_METRES * 2) / SURROUNDINGS_STEP;
const HEIGHT = (WORLD_METRES.z + SURROUNDINGS_METRES * 2) / SURROUNDINGS_STEP;
const ROWS_PER_FRAME = 4;

/** The land around the world of blocks from above, where nobody can walk. Nothing ever changes there. */
export class Surroundings {
  readonly picture = document.createElement("canvas");
  readonly #world: VoxelWorld;
  readonly #context: CanvasRenderingContext2D | null;
  #drawnRows = 0;

  constructor(world: VoxelWorld) {
    this.#world = world;
    this.picture.width = WIDTH;
    this.picture.height = HEIGHT;
    this.#context = this.picture.getContext("2d");
  }

  /** The colour of what lies even further away, and of what is still to be drawn. */
  get ground(): string {
    const [red, green, blue] = colorOf(this.#world.surface);
    return `rgb(${red} ${green} ${blue})`;
  }

  /** The world has become another one. */
  forget(): void {
    this.#drawnRows = 0;
    this.#context?.clearRect(0, 0, WIDTH, HEIGHT);
  }

  /** Call once a frame. */
  refresh(): void {
    for (let count = 0; count < ROWS_PER_FRAME && this.#drawnRows < HEIGHT; count += 1) {
      this.#draw(this.#drawnRows);
      this.#drawnRows += 1;
    }
  }

  #draw(row: number): void {
    const image = new ImageData(WIDTH, 1);
    for (let pixel = 0; pixel < WIDTH; pixel += 1) {
      image.data.set([...this.#colorAt(metresAt(pixel), metresAt(row)), 255], pixel * 4);
    }
    this.#context?.putImageData(image, 0, row);
  }

  #colorAt(x: number, z: number): [red: number, green: number, blue: number] {
    const { isWood } = landColumn(this.#world, Math.floor(x / COLUMN_METRES), Math.floor(z / COLUMN_METRES));
    const ground = this.#groundAt(x, z);
    const rise = ground - this.#groundAt(x - BLOCK_METRES, z - BLOCK_METRES);
    return litBy(colorOf(isWood ? Material.foliage : this.#world.surface), ground, rise);
  }

  #groundAt(x: number, z: number): number {
    return this.#world.groundAt(x / BLOCK_METRES, z / BLOCK_METRES);
  }
}

function metresAt(pixel: number): number {
  return (pixel + 0.5) * SURROUNDINGS_STEP - SURROUNDINGS_METRES;
}
