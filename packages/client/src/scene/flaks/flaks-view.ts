import type { FlakPose } from "@rookmarch/shared/protocol/poses";
import { FLAK_MOUNT, FLAKS_PER_TEAM, teamOfFlak } from "@rookmarch/shared/vehicles/flak";
import { type Group, Object3D, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { Fleet } from "../solid/fleet.ts";
import { solidMaterial } from "../solid/solid-material.ts";
import { FLAK_MODELS, FLAK_VOXEL_METRES, type FlakPart } from "./flak-model.ts";

type Look = { yaw: number; pitch: number };

/** `gunner` is where the one behind it looks, null when nobody is there. */
export type ShownFlak = { pose: FlakPose; gunner: Look | null };

/** How a gun stands that nobody has touched. */
const AT_REST: Look = { yaw: 0, pitch: 0.5 };

/** Draws all flak guns. They stay as their last gunner left them. */
export class FlaksView {
  readonly #material: ShaderMaterial;
  readonly #fleet: Fleet<FlakPart>;
  readonly #base = new Object3D();
  readonly #mount = new Object3D();
  readonly #barrel = new Object3D();
  readonly #looks = new Map<number, Look>();

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze);
    this.#fleet = new Fleet(FLAK_MODELS, this.#material, FLAKS_PER_TEAM);
    this.#base.scale.setScalar(FLAK_VOXEL_METRES);
    this.#base.add(this.#mount);
    this.#mount.position.y = FLAK_MOUNT / FLAK_VOXEL_METRES;
    this.#mount.add(this.#barrel);
  }

  get group(): Group {
    return this.#fleet.group;
  }

  /** Shows exactly these guns. */
  show(flaks: readonly ShownFlak[]): void {
    this.#fleet.clear();
    for (const { pose, gunner } of flaks) {
      const { yaw, pitch } = gunner ?? this.#looks.get(pose.id) ?? AT_REST;
      this.#looks.set(pose.id, { yaw, pitch });
      const team = teamOfFlak(pose.id);
      this.#base.position.set(...pose.place);
      this.#mount.rotation.y = yaw;
      this.#barrel.rotation.x = pitch;
      this.#base.updateMatrixWorld();
      this.#fleet.add(team, "base", this.#base.matrixWorld);
      this.#fleet.add(team, "mount", this.#mount.matrixWorld);
      this.#fleet.add(team, "barrel", this.#barrel.matrixWorld);
    }
    this.#fleet.commit();
  }

  dispose(): void {
    this.#fleet.dispose();
    this.#material.dispose();
  }
}
