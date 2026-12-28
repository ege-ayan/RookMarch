import type { CratePose } from "@rookmarch/shared/protocol/poses";
import { MAX_PLAYERS } from "@rookmarch/shared/rules";
import { Team } from "@rookmarch/shared/team";
import { type Group, Object3D, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { Fleet } from "../solid/fleet.ts";
import { solidMaterial } from "../solid/solid-material.ts";
import { crateModel } from "../weapons/thrown-models.ts";
import { WEAPON_VOXEL_METRES } from "../weapons/weapon-models.ts";

const ONLY_KIND = 0;

/** Draws the boxes of ammunition that lie about. */
export class CratesView {
  readonly #material: ShaderMaterial;
  readonly #fleet: Fleet<"crate">;
  readonly #placed = new Object3D();

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze);
    const crates = {
      [Team.allies]: { crate: crateModel(Team.allies) },
      [Team.axis]: { crate: crateModel(Team.axis) },
      [Team.comintern]: { crate: crateModel(Team.comintern) },
    };
    this.#fleet = new Fleet({ [ONLY_KIND]: crates }, [{ part: "crate", capacity: MAX_PLAYERS }], this.#material);
    this.#placed.scale.setScalar(WEAPON_VOXEL_METRES);
  }

  get group(): Group {
    return this.#fleet.group;
  }

  /** Shows exactly these boxes. */
  show(crates: readonly CratePose[]): void {
    this.#fleet.clear();
    for (const { id, team, place } of crates) {
      this.#placed.position.set(...place);
      // Each lies another way round.
      this.#placed.rotation.y = id * 2.4;
      this.#placed.updateMatrix();
      this.#fleet.add({ kind: ONLY_KIND, make: team }, "crate", this.#placed.matrix);
    }
    this.#fleet.commit();
  }

  dispose(): void {
    this.#fleet.dispose();
    this.#material.dispose();
  }
}
