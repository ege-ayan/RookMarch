import { hasRung, type Ladder } from "@rookmarch/shared/movement/ladders";
import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { InstancedMesh, Object3D, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { type ModelBox, modelGeometry } from "../solid/box-model.ts";
import { solidMaterial } from "../solid/solid-material.ts";

const VOXELS_PER_BLOCK = 10;
const RAIL = "#6f4f30";
const RUNG = "#8b6840";

/** One block of a ladder, measured from the middle of the block's underside. The wall is at -z. */
const PIECE: readonly ModelBox[] = [
  { from: [-4.4, 0, -4.4], to: [-3.3, 10, -3.2], color: RAIL },
  { from: [3.3, 0, -4.4], to: [4.4, 10, -3.2], color: RAIL },
  { from: [-3.3, 2, -4.2], to: [3.3, 3, -3.4], color: RUNG },
  { from: [-3.3, 7, -4.2], to: [3.3, 8, -3.4], color: RUNG },
];

/** Draws all ladders of a world as far as their walls still stand. */
export class LaddersView {
  readonly mesh: InstancedMesh;
  #world: VoxelWorld;
  readonly #material: ShaderMaterial;
  readonly #placed = new Object3D();
  #isStale = true;

  constructor(world: VoxelWorld, haze: Haze) {
    this.#world = world;
    this.#material = solidMaterial(haze);
    const pieces = world.ladders.reduce((sum, { bottom, top }) => sum + top - bottom, 0);
    this.mesh = new InstancedMesh(modelGeometry(PIECE), this.#material, Math.max(1, pieces));
    this.mesh.frustumCulled = false;
    this.#placed.scale.setScalar(BLOCK_METRES / VOXELS_PER_BLOCK);
  }

  /** From now on shows this world, which must have the same ladders as the one before. */
  follow(world: VoxelWorld): void {
    this.#world = world;
    this.spoil();
  }

  /** The world has changed somewhere. */
  spoil(): void {
    this.#isStale = true;
  }

  /** Call for every frame. */
  refresh(): void {
    if (this.#isStale) {
      this.#isStale = false;
      this.mesh.count = 0;
      for (const ladder of this.#world.ladders) {
        this.#add(ladder);
      }
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.dispose();
    this.#material.dispose();
  }

  #add(ladder: Ladder): void {
    this.#placed.rotation.y = Math.atan2(-ladder.wall[0], -ladder.wall[1]);
    for (let y = ladder.bottom; y < ladder.top; y += 1) {
      if (hasRung(this.#world, ladder, y)) {
        this.#placed.position.set((ladder.x + 0.5) * BLOCK_METRES, y * BLOCK_METRES, (ladder.z + 0.5) * BLOCK_METRES);
        this.#placed.updateMatrix();
        this.mesh.setMatrixAt(this.mesh.count, this.#placed.matrix);
        this.mesh.count += 1;
      }
    }
  }
}
