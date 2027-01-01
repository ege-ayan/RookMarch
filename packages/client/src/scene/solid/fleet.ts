import { TEAMS, type Team } from "@rookmarch/shared/team";
import { type BufferGeometry, Color, Group, InstancedMesh, type Material, type Matrix4 } from "three";

import { modelGeometry, type Solid } from "./box-model.ts";

/** The boxes of each part. One without any is never drawn. */
export type Model<Part extends string> = Readonly<Record<Part, readonly Solid[]>>;

/** Every kind of a vehicle, which looks different for each side that builds it. */
export type VehicleModels<Kind extends number, Built> = Readonly<Record<Kind, Readonly<Record<Team, Built>>>>;

/** Which of those something is. */
export type Look = { kind: number; make: Team };

/** A part of every model, and how many copies of it are drawn at most of one model. */
export type FleetPart<Part extends string> = { part: Part; capacity: number };

const WHOLE = new Color(1, 1, 1);

/** Many copies of a few models. Each part of each model takes one draw call while there is any of it. */
export class Fleet<Part extends string> {
  readonly group = new Group();
  readonly #meshes = new Map<string, InstancedMesh>();

  /** `geometryOf` is for models that are not drawn as they were built. */
  constructor(
    models: VehicleModels<number, Model<Part>>,
    parts: readonly FleetPart<Part>[],
    material: Material,
    geometryOf: (solids: readonly Solid[]) => BufferGeometry = modelGeometry,
  ) {
    for (const [kind, makes] of Object.entries(models)) {
      for (const make of TEAMS) {
        for (const { part, capacity } of parts.filter((one) => makes[make][one.part].length > 0)) {
          const mesh = new InstancedMesh(geometryOf(makes[make][part]), material, capacity);
          // Its bounds would have to be worked out anew every frame.
          mesh.frustumCulled = false;
          mesh.setColorAt(0, WHOLE);
          mesh.count = 0;
          mesh.visible = false;
          this.group.add(mesh);
          this.#meshes.set(nameOf({ kind: Number(kind), make }, part), mesh);
        }
      }
    }
  }

  clear(): void {
    for (const mesh of this.#meshes.values()) {
      mesh.count = 0;
      mesh.visible = false;
    }
  }

  /** `tint` multiplies all colours of the part. */
  add(look: Look, part: Part, at: Matrix4, tint: Color = WHOLE): void {
    const mesh = this.#meshes.get(nameOf(look, part));
    if (mesh !== undefined && mesh.count < mesh.instanceMatrix.count) {
      mesh.setMatrixAt(mesh.count, at);
      mesh.setColorAt(mesh.count, tint);
      mesh.count += 1;
      mesh.visible = true;
    }
  }

  /** Call when everything has been added, or the last frame is shown again. */
  commit(): void {
    for (const { visible, instanceMatrix, instanceColor } of this.#meshes.values()) {
      if (visible) {
        instanceMatrix.needsUpdate = true;
      }
      if (visible && instanceColor !== null) {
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
