import { type Group, InstancedMesh, type ShaderMaterial } from "three";

import { type ModelBox, modelGeometry } from "./box-model.ts";

/** Models of which one at a time is shown at the same place. Each is built when it is first needed. */
export class ModelShelf {
  readonly #group: Group;
  readonly #material: ShaderMaterial;
  readonly #meshes = new Map<string, InstancedMesh>();
  #shown: InstancedMesh | null = null;

  constructor(group: Group, material: ShaderMaterial) {
    this.#group = group;
    this.#material = material;
  }

  /** `build` is called only the first time that something is shown under this name. */
  show(name: string, build: () => readonly ModelBox[]): void {
    const mesh = this.#meshes.get(name) ?? this.#add(name, build());
    if (mesh !== this.#shown) {
      this.hide();
      mesh.visible = true;
      this.#shown = mesh;
    }
  }

  hide(): void {
    if (this.#shown !== null) {
      this.#shown.visible = false;
      this.#shown = null;
    }
  }

  dispose(): void {
    for (const mesh of this.#meshes.values()) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
  }

  #add(name: string, model: readonly ModelBox[]): InstancedMesh {
    const mesh = new InstancedMesh(modelGeometry(model), this.#material, 1);
    mesh.setMatrixAt(0, mesh.matrix.identity());
    mesh.frustumCulled = false;
    mesh.visible = false;
    this.#group.add(mesh);
    this.#meshes.set(name, mesh);
    return mesh;
  }
}
