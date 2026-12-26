import { TEAMS, type Team } from "@rookmarch/shared/team";
import { Color, Group, InstancedMesh, type Material, type Matrix4 } from "three";

import { type ModelBox, modelGeometry } from "./box-model.ts";

/** The boxes of each part of a model, for each team. */
export type TeamModels<Part extends string> = Readonly<Record<Team, Readonly<Record<Part, readonly ModelBox[]>>>>;

const WHOLE = new Color(1, 1, 1);

/** Many copies of a model that looks different for each team. Each kind of part takes one draw call. */
export class Fleet<Part extends string> {
  readonly group = new Group();
  readonly #meshes = new Map<string, InstancedMesh>();

  /** `capacity` is how many of each part a team can have. */
  constructor(models: TeamModels<Part>, material: Material, capacity: number) {
    for (const team of TEAMS) {
      for (const [part, boxes] of Object.entries<readonly ModelBox[]>(models[team])) {
        const mesh = new InstancedMesh(modelGeometry(boxes), material, capacity);
        // Its bounds would have to be worked out anew every frame.
        mesh.frustumCulled = false;
        mesh.setColorAt(0, WHOLE);
        this.group.add(mesh);
        this.#meshes.set(nameOf(team, part), mesh);
      }
    }
  }

  clear(): void {
    for (const mesh of this.#meshes.values()) {
      mesh.count = 0;
    }
  }

  /** `tint` multiplies all colours of the part. */
  add(team: Team, part: Part, at: Matrix4, tint: Color = WHOLE): void {
    const mesh = this.#meshes.get(nameOf(team, part));
    if (mesh !== undefined) {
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

function nameOf(team: Team, part: string): string {
  return `${team} ${part}`;
}
