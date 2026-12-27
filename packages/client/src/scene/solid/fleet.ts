import { TEAMS, type Team } from "@rookmarch/shared/team";
import { Color, Group, InstancedMesh, type Material, type Matrix4 } from "three";

import { type ModelBox, modelGeometry } from "./box-model.ts";

/** The boxes of each part. */
export type Model<Part extends string> = Readonly<Record<Part, readonly ModelBox[]>>;

/** Every kind of a vehicle, which looks different for each side that builds it. */
export type VehicleModels<Kind extends number, Part extends string> = Readonly<
  Record<Kind, Readonly<Record<Team, Model<Part>>>>
>;

/** Which of those something is. */
export type Look = { kind: number; make: Team };

const WHOLE = new Color(1, 1, 1);

/** Many copies of a few models. Each part of each model takes one draw call while there is any of it. */
export class Fleet<Part extends string> {
  readonly group = new Group();
  readonly #meshes = new Map<string, InstancedMesh>();
  readonly #capacity: number;

  /** `capacity` is how many of one model are drawn at most. */
  constructor(
    { models, parts }: { models: VehicleModels<number, Part>; parts: readonly Part[] },
    material: Material,
    capacity: number,
  ) {
    this.#capacity = capacity;
    for (const [kind, makes] of Object.entries(models)) {
      for (const make of TEAMS) {
        for (const part of parts) {
          const mesh = new InstancedMesh(modelGeometry(makes[make][part]), material, capacity);
          // Its bounds would have to be worked out anew every frame.
          mesh.frustumCulled = false;
          mesh.setColorAt(0, WHOLE);
          mesh.count = 0;
          this.group.add(mesh);
          this.#meshes.set(nameOf({ kind: Number(kind), make }, part), mesh);
        }
      }
    }
  }

  clear(): void {
    for (const mesh of this.#meshes.values()) {
      mesh.count = 0;
    }
  }

  /** `tint` multiplies all colours of the part. */
  add(look: Look, part: Part, at: Matrix4, tint: Color = WHOLE): void {
    const mesh = this.#meshes.get(nameOf(look, part));
    if (mesh !== undefined && mesh.count < this.#capacity) {
      mesh.setMatrixAt(mesh.count, at);
      mesh.setColorAt(mesh.count, tint);
      mesh.count += 1;
    }
  }

  /** Call when everything has been added, or the last frame is shown again. */
  commit(): void {
    for (const { instanceMatrix, instanceColor } of this.#meshes.values()) {
      instanceMatrix.needsUpdate = true;
      if (instanceColor !== null) {
        instanceColor.needsUpdate = true;
      }
    }
  }

  dispose(): void {
    for (const mesh of this.#meshes.values()) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
  }
}

function nameOf({ kind, make }: Look, part: string): string {
  return `${kind} ${make} ${part}`;
}
