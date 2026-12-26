import type { PlayerPose } from "@rookmarch/shared/protocol/server-message";
import { type Matrix4, Object3D } from "three";

import {
  HIP_ACROSS,
  SHIN_LENGTH,
  SHOULDER,
  SOLDIER_VOXEL_METRES,
  type SoldierPart,
  THIGH_LENGTH,
  TORSO_LENGTH,
} from "./soldier-model.ts";

/** How a soldier's legs move: `phase` in radians goes on with every step, `effort` is 0 standing and 1 running. */
export type Gait = { phase: number; effort: number };

const LEFT = -1;
const RIGHT = 1;

/** The joints of one soldier. Posed for each soldier in turn, so one rig is enough for all. */
export class SoldierRig {
  readonly #root = new Object3D();
  readonly #hips = joint(this.#root);
  readonly #torso = joint(this.#hips);
  readonly #head = joint(this.#torso, 0, TORSO_LENGTH);
  readonly #arms = [LEFT, RIGHT].map((side) => ({
    side,
    shoulder: joint(this.#torso, side * SHOULDER.across, SHOULDER.up),
  }));
  readonly #legs = [LEFT, RIGHT].map((side) => {
    const hip = joint(this.#hips, side * HIP_ACROSS);
    return { side, hip, knee: joint(hip, 0, -THIGH_LENGTH) };
  });

  constructor() {
    this.#root.rotation.order = "YXZ";
    this.#root.scale.setScalar(SOLDIER_VOXEL_METRES);
  }

  /** Calls `place` with every part of a soldier who stands like this. The matrix is only lent. */
  pose(
    { feet, yaw, pitch, isCrouched }: PlayerPose,
    gait: Gait,
    place: (part: SoldierPart, at: Matrix4) => void,
  ): void {
    this.#root.position.set(...feet);
    this.#root.rotation.y = yaw;
    const lean = isCrouched ? 0.45 : 0.12 * gait.effort;
    this.#torso.rotation.x = -lean;
    this.#head.rotation.x = pitch * 0.8 + lean;
    this.#poseLegs(gait, isCrouched);
    for (const { side, shoulder } of this.#arms) {
      shoulder.rotation.x = 0.25 + lean - side * Math.sin(gait.phase) * 0.7 * gait.effort;
    }
    this.#root.updateMatrixWorld();
    place("torso", this.#torso.matrixWorld);
    place("head", this.#head.matrixWorld);
    for (const { shoulder } of this.#arms) {
      place("arm", shoulder.matrixWorld);
    }
    for (const { hip, knee } of this.#legs) {
      place("thigh", hip.matrixWorld);
      place("shin", knee.matrixWorld);
    }
  }

  #poseLegs({ phase, effort }: Gait, isCrouched: boolean): void {
    const rest = isCrouched ? { thigh: 1.25, knee: 1.9 } : { thigh: 0, knee: 0 };
    let height = 0;
    for (const { side, hip, knee } of this.#legs) {
      const thigh = rest.thigh + side * Math.sin(phase) * 0.65 * effort;
      const bend = rest.knee + Math.max(0, side * Math.cos(phase)) * 0.9 * effort;
      hip.rotation.x = thigh;
      knee.rotation.x = -bend;
      height = Math.max(height, THIGH_LENGTH * Math.cos(thigh) + SHIN_LENGTH * Math.cos(thigh - bend));
    }
    // The leg that reaches lowest stands on the ground.
    this.#hips.position.y = height;
  }
}

function joint(parent: Object3D, x = 0, y = 0): Object3D {
  const object = new Object3D();
  object.position.set(x, y, 0);
  parent.add(object);
  return object;
}
