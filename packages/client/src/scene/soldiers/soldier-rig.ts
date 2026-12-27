import type { HandWeapon } from "@rookmarch/shared/combat/arsenal";
import type { PlayerPose } from "@rookmarch/shared/protocol/poses";
import { type Matrix4, Object3D } from "three";

import { Carriage, carriageOf, WEAPON_VOXEL_METRES } from "../weapons/weapon-models.ts";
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
  /** How far a blow has gone: 1 when it strikes, 0 when it is over. */
  blow: number;
};

const LEFT = -1;
const RIGHT = 1;

/** Whoever poses a soldier is told where each part of them is. The matrices are only lent. */
export type Placing = {
  part: (part: SoldierPart, at: Matrix4) => void;
  weapon: (weapon: HandWeapon, at: Matrix4) => void;
};

type Turn = readonly [x: number, y: number, z: number];

/**
 * Where a weapon is gripped, in voxels from between the shoulders, and how the arms reach for it. A
 * rifle is pressed to the right shoulder, and a launcher lies on it.
 */
const CARRIAGES: Readonly<Record<Carriage, { grip: Turn; left: Turn; right: Turn }>> = {
  [Carriage.long]: { grip: [1.6, 0.6, -6.5], left: [1.42, 0, 0.52], right: [1.05, 0, -0.32] },
  [Carriage.shoulder]: { grip: [3.6, 1.2, -4], left: [1.42, 0, 0.52], right: [1.05, 0, -0.32] },
  [Carriage.short]: { grip: [0.6, 0.4, -9], left: [1.45, 0, 0.44], right: [1.5, 0, -0.36] },
  [Carriage.blade]: { grip: [4, -3.4, -7.6], left: [0.25, 0, -0.1], right: [1.1, 0, 0] },
};
/** How far the arm with the blade comes down in a blow, in radians. */
const BLOW_TURN = 1.3;

/** Whoever is down sits on the ground with the legs out, leaning back. */
const SITTING = { lean: -0.3, height: 1.6 } as const;

/** The joints of one soldier. Posed for each soldier in turn, so one rig is enough for all. */
export class SoldierRig {
  readonly #root = new Object3D();
  readonly #hips = joint(this.#root);
  readonly #torso = joint(this.#hips);
  readonly #head = joint(this.#torso, 0, TORSO_LENGTH);
  readonly #shoulders = joint(this.#torso, 0, SHOULDER.up);
  readonly #harness = joint(this.#torso, 0, SHOULDER.up);
  readonly #weapon = joint(this.#shoulders);
  readonly #leftArm = joint(this.#shoulders, LEFT * SHOULDER.across);
  readonly #rightArm = joint(this.#shoulders, RIGHT * SHOULDER.across);
  readonly #legs = [LEFT, RIGHT].map((side) => {
    const hip = joint(this.#hips, side * HIP_ACROSS);
    return { side, hip, knee: joint(hip, 0, -THIGH_LENGTH) };
  });

  constructor() {
    this.#root.rotation.order = "YXZ";
    this.#root.scale.setScalar(SOLDIER_VOXEL_METRES);
    this.#weapon.scale.setScalar(WEAPON_VOXEL_METRES / SOLDIER_VOXEL_METRES);
    this.#leftArm.rotation.order = "YXZ";
    this.#rightArm.rotation.order = "YXZ";
  }

  /** Places every part of a soldier who stands like this, with nothing in their hands for a null `weapon`. */
  pose(
    { feet, yaw, pitch, isCrouched, isDown, isAiming, isAlive, isParachuting }: PlayerPose,
    weapon: HandWeapon | null,
    motion: Motion,
    place: Placing,
  ): void {
    this.#root.position.set(...feet);
    this.#root.rotation.set((motion.fall * Math.PI) / 2, yaw, 0);
    const upright = isCrouched ? 0.45 : 0.12 * motion.effort;
    const lean = isDown ? SITTING.lean : upright;
    this.#torso.rotation.x = -lean;
    this.#head.rotation.x = pitch * 0.8 + lean;
    // Carried lower while not aiming, and lowest when running. The dead have it lying on them.
    const lowered = (isAiming ? 0 : 0.2 + 0.3 * motion.effort) + motion.fall * 1.2;
    this.#shoulders.rotation.x = pitch * (1 - motion.fall) + lean - lowered;
    // Across the chest in a sprint.
    this.#shoulders.rotation.y = isAiming ? 0 : motion.sprint * 0.6;
    this.#poseArms(weapon === null ? Carriage.long : carriageOf(weapon), motion.blow);
    this.#poseLegs(motion, restOf(isDown, isCrouched));
    this.#root.updateMatrixWorld();
    place.part("torso", this.#torso.matrixWorld);
    place.part("head", this.#head.matrixWorld);
    if (weapon !== null) {
      place.weapon(weapon, this.#weapon.matrixWorld);
    }
    if (isParachuting && isAlive) {
      place.part("parachute", this.#harness.matrixWorld);
    }
    for (const { matrixWorld } of [this.#leftArm, this.#rightArm]) {
      place.part("arm", matrixWorld);
    }
    for (const { hip, knee } of this.#legs) {
      place.part("thigh", hip.matrixWorld);
      place.part("shin", knee.matrixWorld);
    }
  }

  #poseArms(carriage: Carriage, blow: number): void {
    const { grip, left, right } = CARRIAGES[carriage];
    const [x, y, z] = grip;
    this.#leftArm.rotation.set(...left);
    this.#rightArm.rotation.set(...right);
    this.#weapon.position.set(x, y, z);
    this.#weapon.rotation.x = 0;
    if (carriage === Carriage.blade) {
      this.#rightArm.rotation.x += blow * 0.5;
      this.#weapon.position.set(x - blow * 2, y + blow * 3, z - blow * 1.5);
      this.#weapon.rotation.x = -0.3 - blow * BLOW_TURN;
    }
  }

  #poseLegs({ stride, effort }: Motion, rest: { thigh: number; knee: number }): void {
    let height: number = SITTING.height;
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

function restOf(isDown: boolean, isCrouched: boolean): { thigh: number; knee: number } {
  if (isDown) {
    return { thigh: 1.45, knee: 0.25 };
  }
  return isCrouched ? { thigh: 1.4, knee: 2.2 } : { thigh: 0, knee: 0 };
}

function joint(parent: Object3D, x = 0, y = 0, z = 0): Object3D {
  const object = new Object3D();
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}
