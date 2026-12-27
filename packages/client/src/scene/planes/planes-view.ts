import type { PlanePose } from "@rookmarch/shared/protocol/poses";
import { PLANE_TRAITS } from "@rookmarch/shared/vehicles/plane-kinds";
import { Color, Group, Object3D, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { Fleet } from "../solid/fleet.ts";
import { solidMaterial } from "../solid/solid-material.ts";
import { PLANE_MODELS } from "./plane-models.ts";
import { PLANE_VOXEL_METRES, type PlanePart } from "./plane-parts.ts";
import { PropellerDiscs } from "./propeller-discs.ts";

const PARTS: readonly PlanePart[] = ["airframe", "blades", "wheels"];
/** More than any map has of one model, and propellers for all of them. */
const CAPACITY = { planes: 8, propellers: 48 } as const;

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
    this.#fleet = new Fleet({ models: PLANE_MODELS, parts: PARTS }, this.#material, CAPACITY.planes);
    this.#airframe.rotation.order = "YXZ";
    this.#airframe.scale.setScalar(PLANE_VOXEL_METRES);
    this.#airframe.add(this.#propeller);
    this.#discs = new PropellerDiscs(haze, CAPACITY.propellers);
    this.group.add(this.#fleet.group, this.#discs.mesh);
  }

  /** Shows exactly these aircraft, `seconds` after the last frame. */
  show(planes: readonly PlanePose[], seconds: number): void {
    this.#fleet.clear();
    this.#discs.clear(seconds);
    for (const plane of planes) {
      const { kind, make, place, yaw, pitch, roll, health, isParked } = plane;
      const tint = WHOLE.clone().lerp(BURNT, 1 - health / PLANE_TRAITS[kind].health);
      this.#airframe.position.set(...place);
      this.#airframe.rotation.set(pitch, yaw, roll);
      this.#airframe.updateMatrixWorld();
      this.#fleet.add(plane, "airframe", this.#airframe.matrixWorld, tint);
      if (isParked) {
        this.#fleet.add(plane, "wheels", this.#airframe.matrixWorld, tint);
      }
      for (const { at, reach } of PLANE_MODELS[kind][make].propellers) {
        this.#propeller.position.set(...at);
        this.#propeller.rotation.z = isParked ? AT_REST : 0;
        this.#propeller.scale.setScalar(isParked ? 1 : reach);
        this.#propeller.updateMatrixWorld();
        if (isParked) {
          this.#fleet.add(plane, "blades", this.#propeller.matrixWorld, tint);
        } else {
          this.#discs.add(this.#propeller.matrixWorld);
        }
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
