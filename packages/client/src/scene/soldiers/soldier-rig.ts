import { Weapon } from "@rookmarch/shared/combat/arsenal";
import type { HandWeapon } from "@rookmarch/shared/combat/soldier";
import type { PlayerPose } from "@rookmarch/shared/protocol/poses";
import { type Matrix4, Object3D } from "three";

import { RIFLE_VOXEL_METRES } from "../weapons/rifle-model.ts";
import {
  HIP_ACROSS,
  SHIN_LENGTH,
  SHOULDER,
  SOLDIER_VOXEL_METRES,
  type SoldierPart,
  THIGH_LENGTH,
  TORSO_LENGTH,
} from "./soldier-model.ts";

/** What a soldier's movements have led to so far. */
export type Motion = {
  /** In radians. Goes on with every step. */
  stride: number;
  /** 0 is standing and 1 is running. */
  effort: number;
  /** 0 is walking at most and 1 is sprinting. */
  sprint: number;
  /** 0 is on their feet and 1 is on their back. */
  fall: number;
};

const LEFT = -1;
const RIGHT = 1;

/** What a soldier has in their hands is a part like any other. */
const WEAPON_PARTS: Readonly<Record<HandWeapon, SoldierPart>> = {
  [Weapon.rifle]: "rifle",
  [Weapon.submachineGun]: "submachineGun",
  [Weapon.lightMachineGun]: "lightMachineGun",
  [Weapon.launcher]: "launcher",
};

/** Places in voxels from between the shoulders, where a rifle is pressed to the right one. */
const GRIP = { across: 1.6, up: 0.6, ahead: 6.5 } as const;
/** The launcher lies on the shoulder. */
const LAUNCHER_GRIP = { across: 3.6, up: 1.2, ahead: 4 } as const;

/** The joints of one soldier. Posed for each soldier in turn, so one rig is enough for all. */
export class SoldierRig {
  readonly #root = new Object3D();
  readonly #hips = joint(this.#root);
  readonly #torso = joint(this.#hips);
  readonly #head = joint(this.#torso, 0, TORSO_LENGTH);
  readonly #shoulders = joint(this.#torso, 0, SHOULDER.up);
  readonly #harness = joint(this.#torso, 0, SHOULDER.up);
  /** Of everything that is held like a rifle. */
  readonly #rifle = joint(this.#shoulders, GRIP.across, GRIP.up, -GRIP.ahead);
  readonly #launcher = joint(this.#shoulders, LAUNCHER_GRIP.across, LAUNCHER_GRIP.up, -LAUNCHER_GRIP.ahead);
  readonly #arms = [joint(this.#shoulders, LEFT * SHOULDER.across), joint(this.#shoulders, RIGHT * SHOULDER.across)];
  readonly #legs = [LEFT, RIGHT].map((side) => {
    const hip = joint(this.#hips, side * HIP_ACROSS);
    return { side, hip, knee: joint(hip, 0, -THIGH_LENGTH) };
  });

  constructor() {
    this.#root.rotation.order = "YXZ";
    this.#root.scale.setScalar(SOLDIER_VOXEL_METRES);
    for (const weapon of [this.#rifle, this.#launcher]) {
      weapon.scale.setScalar(RIFLE_VOXEL_METRES / SOLDIER_VOXEL_METRES);
    }
    const [left, right] = this.#arms;
    // The left hand holds the forestock, the right one the grip.
    left?.rotation.set(1.42, 0, 0.52, "YXZ");
    right?.rotation.set(1.05, 0, -0.32, "YXZ");
  }

  /**
   * Calls `place` with every part of a soldier who stands like this, with nothing in their hands for a
   * null `weapon`. The matrix is only lent.
   */
  pose(
    { feet, yaw, pitch, isCrouched, isAiming, isAlive, isParachuting }: PlayerPose,
    weapon: HandWeapon | null,
    motion: Motion,
    place: (part: SoldierPart, at: Matrix4) => void,
  ): void {
    this.#root.position.set(...feet);
    this.#root.rotation.set((motion.fall * Math.PI) / 2, yaw, 0);
    const lean = isCrouched ? 0.45 : 0.12 * motion.effort;
    this.#torso.rotation.x = -lean;
    this.#head.rotation.x = pitch * 0.8 + lean;
    // Carried lower while not aiming, and lowest when running. The dead have it lying on them.
    const lowered = (isAiming ? 0 : 0.2 + 0.3 * motion.effort) + motion.fall * 1.2;
    this.#shoulders.rotation.x = pitch * (1 - motion.fall) + lean - lowered;
    // Across the chest in a sprint.
    this.#shoulders.rotation.y = isAiming ? 0 : motion.sprint * 0.6;
    this.#poseLegs(motion, isCrouched);
    this.#root.updateMatrixWorld();
    place("torso", this.#torso.matrixWorld);
    place("head", this.#head.matrixWorld);
    if (weapon !== null) {
      const { matrixWorld } = weapon === Weapon.launcher ? this.#launcher : this.#rifle;
      place(WEAPON_PARTS[weapon], matrixWorld);
    }
    if (isParachuting && isAlive) {
      place("parachute", this.#harness.matrixWorld);
    }
    for (const shoulder of this.#arms) {
      place("arm", shoulder.matrixWorld);
    }
    for (const { hip, knee } of this.#legs) {
      place("thigh", hip.matrixWorld);
      place("shin", knee.matrixWorld);
    }
  }

  #poseLegs({ stride, effort }: Motion, isCrouched: boolean): void {
    const rest = isCrouched ? { thigh: 1.4, knee: 2.2 } : { thigh: 0, knee: 0 };
    let height = 0;
    for (const { side, hip, knee } of this.#legs) {
      const thigh = rest.thigh + side * Math.sin(stride) * 0.65 * effort;
      const bend = rest.knee + Math.max(0, side * Math.cos(stride)) * 0.9 * effort;
      hip.rotation.x = thigh;
      knee.rotation.x = -bend;
      height = Math.max(height, THIGH_LENGTH * Math.cos(thigh) + SHIN_LENGTH * Math.cos(thigh - bend));
    }
    // The leg that reaches lowest stands on the ground.
    this.#hips.position.y = height;
  }
}

function joint(parent: Object3D, x = 0, y = 0, z = 0): Object3D {
  const object = new Object3D();
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}
