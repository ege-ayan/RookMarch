import type { PlanePose } from "@rookmarch/shared/protocol/poses";
import { FULL_PLANE_HEALTH, PLANES_PER_TEAM, teamOfPlane } from "@rookmarch/shared/vehicles/plane";
import { Color, type Group, Object3D, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { Fleet } from "../solid/fleet.ts";
import { solidMaterial } from "../solid/solid-material.ts";
import { NOSE, PLANE_MODELS, PLANE_VOXEL_METRES, type PlanePart } from "./plane-model.ts";

/** Radians per second. Not a whole part of a turn in one frame, or it would seem to stand still. */
const PROPELLER_SPEED = 47;

const WHOLE = new Color(1, 1, 1);
const BURNT = new Color(0.25, 0.23, 0.22);

/** Draws all aircraft. */
export class PlanesView {
  readonly #material: ShaderMaterial;
  readonly #fleet: Fleet<PlanePart>;
  readonly #airframe = new Object3D();
  readonly #propeller = new Object3D();
  #turn = 0;

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze);
    this.#fleet = new Fleet(PLANE_MODELS, this.#material, PLANES_PER_TEAM);
    this.#airframe.rotation.order = "YXZ";
    this.#airframe.scale.setScalar(PLANE_VOXEL_METRES);
    this.#airframe.add(this.#propeller);
    this.#propeller.position.z = -NOSE;
  }

  get group(): Group {
    return this.#fleet.group;
  }

  /** Shows exactly these aircraft, `seconds` after the last frame. */
  show(planes: readonly PlanePose[], seconds: number): void {
    this.#turn = (this.#turn + PROPELLER_SPEED * seconds) % (Math.PI * 2);
    this.#fleet.clear();
    for (const { id, place, yaw, pitch, roll, health, isParked } of planes) {
      const team = teamOfPlane(id);
      const tint = WHOLE.clone().lerp(BURNT, 1 - health / FULL_PLANE_HEALTH);
      this.#airframe.position.set(...place);
      this.#airframe.rotation.set(pitch, yaw, roll);
      this.#propeller.rotation.z = isParked ? 0.5 : this.#turn;
      this.#airframe.updateMatrixWorld();
      this.#fleet.add(team, "airframe", this.#airframe.matrixWorld, tint);
      this.#fleet.add(team, "propeller", this.#propeller.matrixWorld, tint);
      if (isParked) {
        this.#fleet.add(team, "wheels", this.#airframe.matrixWorld, tint);
      }
    }
    this.#fleet.commit();
  }

  dispose(): void {
    this.#fleet.dispose();
    this.#material.dispose();
  }
}
