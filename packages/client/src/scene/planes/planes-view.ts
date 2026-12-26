import type { PlanePose } from "@rookmarch/shared/protocol/poses";
import { FULL_PLANE_HEALTH, PLANE_COUNT, PLANES_PER_TEAM, teamOfPlane } from "@rookmarch/shared/vehicles/plane";
import { Color, Group, Object3D, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { Fleet } from "../solid/fleet.ts";
import { solidMaterial } from "../solid/solid-material.ts";
import { BLADE_VOXELS, NOSE, PLANE_MODELS, PLANE_VOXEL_METRES, type PlanePart } from "./plane-model.ts";
import { PropellerDiscs } from "./propeller-discs.ts";

/** How a propeller at rest stands, in radians. */
const AT_REST = 0.5;

const WHOLE = new Color(1, 1, 1);
const BURNT = new Color(0.25, 0.23, 0.22);

/** Draws all aircraft. */
export class PlanesView {
  readonly group = new Group();
  readonly #material: ShaderMaterial;
  readonly #fleet: Fleet<PlanePart>;
  readonly #airframe = new Object3D();
  readonly #propeller = new Object3D();
  readonly #discs: PropellerDiscs;

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze);
    this.#fleet = new Fleet(PLANE_MODELS, this.#material, PLANES_PER_TEAM);
    this.#airframe.rotation.order = "YXZ";
    this.#airframe.scale.setScalar(PLANE_VOXEL_METRES);
    this.#airframe.add(this.#propeller);
    this.#propeller.position.z = -NOSE;
    this.#discs = new PropellerDiscs(haze, PLANE_COUNT);
    this.group.add(this.#fleet.group, this.#discs.mesh);
  }

  /** Shows exactly these aircraft, `seconds` after the last frame. */
  show(planes: readonly PlanePose[], seconds: number): void {
    this.#fleet.clear();
    this.#discs.clear(seconds);
    for (const { id, place, yaw, pitch, roll, health, isParked } of planes) {
      const team = teamOfPlane(id);
      const tint = WHOLE.clone().lerp(BURNT, 1 - health / FULL_PLANE_HEALTH);
      this.#airframe.position.set(...place);
      this.#airframe.rotation.set(pitch, yaw, roll);
      this.#propeller.rotation.z = isParked ? AT_REST : 0;
      this.#propeller.scale.setScalar(isParked ? 1 : BLADE_VOXELS[team]);
      this.#airframe.updateMatrixWorld();
      this.#fleet.add(team, "airframe", this.#airframe.matrixWorld, tint);
      if (isParked) {
        this.#fleet.add(team, "blades", this.#propeller.matrixWorld, tint);
        this.#fleet.add(team, "wheels", this.#airframe.matrixWorld, tint);
      } else {
        this.#discs.add(this.#propeller.matrixWorld);
      }
    }
    this.#fleet.commit();
    this.#discs.commit();
  }

  dispose(): void {
    this.#fleet.dispose();
    this.#discs.dispose();
    this.#material.dispose();
  }
}
