import type { Position } from "@rookmarch/shared/movement/collision";
import type { StoreKind } from "@rookmarch/shared/night/stores";
import { Group, InstancedMesh, Object3D, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { modelGeometry } from "../solid/box-model.ts";
import { solidMaterial } from "../solid/solid-material.ts";
import { STORE_MODELS, STORE_VOXEL_METRES } from "./store-models.ts";

export type ShownStore = { kind: StoreKind; place: Position; yaw: number };

/** Draws the stores of a night. */
export class StoresView {
  readonly group = new Group();
  readonly #material: ShaderMaterial;
  #shown: readonly ShownStore[] = [];
  #meshes: InstancedMesh[] = [];

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze);
  }

  /** Shows exactly these. Costs nothing as long as it is the same list. */
  show(stores: readonly ShownStore[]): void {
    if (stores === this.#shown) {
      return;
    }
    this.#shown = stores;
    this.#clear();
    this.#meshes = stores.map(({ kind, place, yaw }) => {
      const mesh = new InstancedMesh(modelGeometry(STORE_MODELS[kind]), this.#material, 1);
      const placed = new Object3D();
      placed.position.set(...place);
      placed.rotation.y = yaw;
      placed.scale.setScalar(STORE_VOXEL_METRES);
      placed.updateMatrix();
      mesh.setMatrixAt(0, placed.matrix);
      mesh.computeBoundingSphere();
      this.group.add(mesh);
      return mesh;
    });
  }

  dispose(): void {
    this.#clear();
    this.#material.dispose();
  }

  #clear(): void {
    this.group.clear();
    for (const mesh of this.#meshes) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
  }
}
