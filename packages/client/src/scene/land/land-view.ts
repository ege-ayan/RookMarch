import type { Stage } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { type Box3, Group, type Vector3 } from "three";

import { blockMaterial } from "../chunks/block-material.ts";
import { ChunksView } from "../chunks/chunks-view.ts";
import type { MeshWorkers } from "../chunks/mesh-workers.ts";
import { CLIMATE_LOOKS, type ClimateLook } from "../climates.ts";
import type { Haze } from "../finish.ts";
import { hideBeyond } from "../hide-beyond.ts";
import { LaddersView } from "../ladders/ladders-view.ts";
import { OutskirtsView } from "../outskirts/outskirts-view.ts";
import { Snowfall } from "../sky/snowfall.ts";
import { Sun } from "../sun/sun.ts";

/** All of a map that does not move: its blocks and ladders, and the land around it. */
export class LandView {
  readonly group = new Group();
  readonly look: ClimateLook;
  readonly #chunks: ChunksView;
  readonly #ladders: LaddersView;
  readonly #outskirts: OutskirtsView;
  /** Null where it does not snow. */
  readonly #snowfall: Snowfall | null;
  #world: VoxelWorld;
  readonly #material: ReturnType<typeof blockMaterial>;

  constructor({ map, world }: Stage, haze: Haze, workers: MeshWorkers) {
    this.#world = world;
    this.look = CLIMATE_LOOKS[map.climate];
    this.#material = blockMaterial(haze, this.look.repaint);
    this.#chunks = new ChunksView(world, this.#material, workers);
    this.#ladders = new LaddersView(world, haze);
    this.#outskirts = new OutskirtsView({ world, look: this.look }, haze);
    this.group.add(this.#chunks.group, this.#ladders.mesh, this.#outskirts.group);
    this.#snowfall = this.look.isSnowing === true ? new Snowfall(world, haze) : null;
    if (this.#snowfall !== null) {
      this.group.add(this.#snowfall.points);
    }
  }

  /** How much of what is around the eyes is shown, from 0 to 1. */
  get shownShare(): number {
    return this.#chunks.shownShare;
  }

  /** From now on shows this world, which must have the same blocks as the one before. */
  follow(world: VoxelWorld): void {
    this.#world = world;
    this.#chunks.follow(world);
    this.#ladders.follow(world);
    this.#snowfall?.follow(world);
  }

  /** Shows these chunks as they are now. */
  spoil(chunks: Iterable<number>): void {
    this.#chunks.spoil(chunks);
    this.#snowfall?.spoil(chunks);
    this.#ladders.spoil();
  }

  isSolidAt({ x, y, z }: Vector3): boolean {
    return this.#world.isSolidAt(
      Math.floor(x / BLOCK_METRES),
      Math.floor(y / BLOCK_METRES),
      Math.floor(z / BLOCK_METRES),
    );
  }

  /** Call for every frame, with where it is seen from. */
  refresh(eyes: Position): void {
    this.#chunks.refresh(eyes);
    this.#ladders.refresh();
  }

  /** The parts of the world where other blocks are shown than when this was asked last. */
  takeChanges(): readonly Box3[] {
    return this.#chunks.takeChanges();
  }

  /** Shows the sun all that casts a shadow, also what the haze hides. */
  expose(): void {
    Sun.castFromLand(this.#chunks.meshes);
    for (const mesh of this.#chunks.meshes) {
      mesh.visible = true;
    }
    this.#chunks.turnFromSun();
  }

  /** Leaves out what the haze hides, and what is turned away from the eyes. */
  showTo(eyes: Position, metres: number): void {
    this.#chunks.turnTo(eyes);
    hideBeyond(this.#chunks.meshes, eyes, metres);
    hideBeyond(this.#outskirts.meshes, eyes, metres);
  }

  dispose(): void {
    this.#chunks.dispose();
    this.#ladders.dispose();
    this.#outskirts.dispose();
    this.#snowfall?.dispose();
    this.#material.dispose();
  }
}
