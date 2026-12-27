import type { Stage } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { Group } from "three";

import { blockMaterial } from "../chunks/block-material.ts";
import { ChunksView } from "../chunks/chunks-view.ts";
import type { MeshWorkers } from "../chunks/mesh-workers.ts";
import { CLIMATE_LOOKS, type ClimateLook } from "../climates.ts";
import type { Haze } from "../finish.ts";
import { hideBeyond } from "../hide-beyond.ts";
import { LaddersView } from "../ladders/ladders-view.ts";
import { OutskirtsView } from "../outskirts/outskirts-view.ts";

/** All of a map that does not move: its blocks and ladders, and the land around it. */
export class LandView {
  readonly group = new Group();
  readonly look: ClimateLook;
  readonly #chunks: ChunksView;
  readonly #ladders: LaddersView;
  readonly #outskirts: OutskirtsView;
  readonly #material: ReturnType<typeof blockMaterial>;

  constructor({ map, world }: Stage, haze: Haze, workers: MeshWorkers) {
    this.look = CLIMATE_LOOKS[map.climate];
    this.#material = blockMaterial(haze);
    this.#chunks = new ChunksView(world, this.#material, workers);
    this.#ladders = new LaddersView(world, haze);
    this.#outskirts = new OutskirtsView({ world, look: this.look }, haze);
    this.group.add(this.#chunks.group, this.#ladders.mesh, this.#outskirts.group);
  }

  complete(): Promise<void> {
    return this.#chunks.complete();
  }

  /** From now on shows this world, which must have the same blocks as the one before. */
  follow(world: VoxelWorld): void {
    this.#chunks.follow(world);
    this.#ladders.follow(world);
  }

  /** Shows these chunks as they are now. */
  spoil(chunks: Iterable<number>): void {
    this.#chunks.spoil(chunks);
    this.#ladders.spoil();
  }

  /** Call for every frame. */
  refresh(): void {
    this.#chunks.refresh();
    this.#ladders.refresh();
  }

  /** Leaves out what the haze hides. */
  hideBeyond(eyes: Position, metres: number): void {
    hideBeyond(this.#chunks.meshes, eyes, metres);
    hideBeyond(this.#outskirts.meshes, eyes, metres);
  }

  dispose(): void {
    this.#chunks.dispose();
    this.#ladders.dispose();
    this.#outskirts.dispose();
    this.#material.dispose();
  }
}
