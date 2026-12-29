import { CrateKind, type CratePose } from "@rookmarch/shared/protocol/poses";
import { MAX_PLAYERS } from "@rookmarch/shared/rules";
import { Team } from "@rookmarch/shared/team";
import { type Group, Object3D, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import type { ModelBox } from "../solid/box-model.ts";
import { Fleet, type Model } from "../solid/fleet.ts";
import { solidMaterial } from "../solid/solid-material.ts";
import { crateModel, laidMineModel, medicineCrateModel } from "../weapons/thrown-models.ts";
import { WEAPON_VOXEL_METRES } from "../weapons/weapon-models.ts";

/** Everybody may have two of them out, and the map has some of its own. */
const CAPACITY = MAX_PLAYERS * 2;

/** Draws the boxes that stand about, and the mines. */
export class CratesView {
  readonly #material: ShaderMaterial;
  readonly #fleet: Fleet<"crate">;
  readonly #placed = new Object3D();

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze);
    const models = {
      [CrateKind.ammunition]: byTeam(crateModel),
      [CrateKind.medicine]: byTeam(medicineCrateModel),
      [CrateKind.mine]: byTeam(laidMineModel),
    };
    this.#fleet = new Fleet(models, [{ part: "crate", capacity: CAPACITY }], this.#material);
    this.#placed.scale.setScalar(WEAPON_VOXEL_METRES);
  }

  get group(): Group {
    return this.#fleet.group;
  }

  /** Shows exactly these. */
  show(crates: readonly CratePose[]): void {
    this.#fleet.clear();
    for (const { id, kind, team, place } of crates) {
      this.#placed.position.set(...place);
      // Each lies another way round.
      this.#placed.rotation.y = id * 2.4;
      this.#placed.updateMatrix();
      this.#fleet.add({ kind, make: team }, "crate", this.#placed.matrix);
    }
    this.#fleet.commit();
  }

  dispose(): void {
    this.#fleet.dispose();
    this.#material.dispose();
  }
}

function byTeam(build: (team: Team) => ModelBox[]): Readonly<Record<Team, Model<"crate">>> {
  return {
    [Team.allies]: { crate: build(Team.allies) },
    [Team.axis]: { crate: build(Team.axis) },
    [Team.comintern]: { crate: build(Team.comintern) },
  };
}
