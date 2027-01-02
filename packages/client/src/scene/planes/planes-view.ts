import type { PlanePose } from "@rookmarch/shared/protocol/poses";
import { PlanePart as Part, type PlaneFaults } from "@rookmarch/shared/vehicles/plane-faults";
import { planeTraits } from "@rookmarch/shared/vehicles/plane-traits";
import { Color, Group, Object3D, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { Fleet, type FleetPart } from "../solid/fleet.ts";
import { solidMaterial } from "../solid/solid-material.ts";
import { PLANE_MODELS } from "./plane-models.ts";
import { PLANE_VOXEL_METRES, type PlanePart } from "./plane-parts.ts";
import { PropellerDiscs } from "./propeller-discs.ts";
import { type Side, tornGeometry } from "./torn-wings.ts";

/** More than any map has of one model, and propellers for all of them. */
const AIRFRAME: FleetPart<PlanePart> = { part: "airframe", capacity: 8 };
const PARTS: readonly FleetPart<PlanePart>[] = [AIRFRAME, { part: "canopy", capacity: 8 }];
const MOST_PROPELLERS = 48;

const WHOLE = new Color(1, 1, 1);
const BURNT = new Color(0.25, 0.23, 0.22);

/** Draws all aircraft. */
export class PlanesView {
  readonly group = new Group();
  readonly #material: ShaderMaterial;
  readonly #fleet: Fleet<PlanePart>;
  /** The airframes that have lost their left wing, the right one, or both. */
  readonly #torn: Readonly<Record<"left" | "right" | "both", Fleet<PlanePart>>>;
  readonly #airframe = new Object3D();
  readonly #propeller = new Object3D();
  readonly #discs: PropellerDiscs;

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze);
    this.#fleet = new Fleet(PLANE_MODELS, PARTS, this.#material);
    const without = (...sides: readonly Side[]): Fleet<PlanePart> => {
      return new Fleet(PLANE_MODELS, [AIRFRAME], this.#material, (solids) => tornGeometry(solids, sides));
    };
    this.#torn = { left: without(-1), right: without(1), both: without(-1, 1) };
    this.#airframe.rotation.order = "YXZ";
    this.#airframe.scale.setScalar(PLANE_VOXEL_METRES);
    this.#airframe.add(this.#propeller);
    this.#discs = new PropellerDiscs(haze, MOST_PROPELLERS);
    this.group.add(...this.#fleets.map(({ group }) => group), this.#discs.mesh);
  }

  get #fleets(): Fleet<PlanePart>[] {
    return [this.#fleet, ...Object.values(this.#torn)];
  }

  #airframesWith(faults: PlaneFaults): Fleet<PlanePart> {
    const { left, right, both } = this.#torn;
    if (faults[Part.leftWing]) {
      return faults[Part.rightWing] ? both : left;
    }
    return faults[Part.rightWing] ? right : this.#fleet;
  }

  /** Shows exactly these aircraft, `seconds` after the last frame. The player sits in the one with the id `boarded`. */
  show(planes: readonly PlanePose[], boarded: number | null, seconds: number): void {
    for (const fleet of this.#fleets) {
      fleet.clear();
    }
    this.#discs.clear(seconds);
    for (const plane of planes) {
      const { kind, make, place, yaw, pitch, roll, health } = plane;
      const tint = WHOLE.clone().lerp(BURNT, 1 - health / planeTraits(plane).health);
      this.#airframe.position.set(...place);
      this.#airframe.rotation.set(pitch, yaw, roll);
      this.#airframe.updateMatrixWorld();
      this.#airframesWith(plane.faults).add(plane, "airframe", this.#airframe.matrixWorld, tint);
      if (plane.id !== boarded) {
        this.#fleet.add(plane, "canopy", this.#airframe.matrixWorld, tint);
      }
      for (const { at, reach } of PLANE_MODELS[kind][make].propellers) {
        this.#propeller.position.set(...at);
        this.#propeller.scale.setScalar(reach);
        this.#propeller.updateMatrixWorld();
        this.#discs.add(this.#propeller.matrixWorld);
      }
    }
    for (const fleet of this.#fleets) {
      fleet.commit();
    }
    this.#discs.commit();
  }

  dispose(): void {
    for (const fleet of this.#fleets) {
      fleet.dispose();
    }
    this.#discs.dispose();
    this.#material.dispose();
  }
}
