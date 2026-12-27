import { type HandWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";
import type { PlayerPose } from "@rookmarch/shared/protocol/poses";
import { MathUtils, type Matrix4, Object3D, Vector3 } from "three";

import { gripsOf } from "../weapons/holds.ts";
import { type Spot, spotAt, type Track } from "../weapons/track.ts";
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
  /** How far a blow has gone: 0 when it begins, 1 when it is over. */
  blow: number;
  /** 0 is holding a weapon ready and 1 is loading it. */
  load: number;
  /** For how many seconds they have been loading. */
  loading: number;
};

const LEFT = -1;
const RIGHT = 1;

/** Whoever poses a soldier is told where each part of them is. The matrices are only lent. */
export type Placing = {
  part: (part: SoldierPart, at: Matrix4) => void;
  weapon: (weapon: HandWeapon, at: Matrix4) => void;
};

/** Where a weapon is gripped, in voxels from between the shoulders, and how it is turned, in radians. */
type Stand = { at: Spot; turn: Spot };

/** A rifle is pressed to the right shoulder, and a launcher lies on it. */
const CARRIED: Readonly<Record<Carriage, Stand>> = {
  [Carriage.long]: { at: [1.6, 0.6, -6.5], turn: [0, 0, 0] },
  [Carriage.shoulder]: { at: [3.6, 1.2, -4], turn: [0, 0, 0] },
  [Carriage.short]: { at: [0.6, 0.4, -9], turn: [0, 0, 0] },
  [Carriage.blade]: { at: [4, -3.4, -6.6], turn: [-0.3, 0, 0] },
};
/** The butt comes around from the right, a tube is shoved ahead, and everything else comes down from above. */
const STRUCK: Readonly<Record<Carriage, Stand>> = {
  [Carriage.long]: { at: [-1.4, 1.4, -7.4], turn: [0, 2.35, 0.2] },
  [Carriage.shoulder]: { at: [1.4, 1.4, -8.4], turn: [0, 0.5, 0] },
  [Carriage.short]: { at: [-1, 0.4, -9.4], turn: [-0.7, 0.4, 0.4] },
  [Carriage.blade]: { at: [-0.4, -0.6, -9.2], turn: [-1.7, 0.6, 0.5] },
};
const RAISED: Stand = { at: [5.4, 5, -3.4], turn: [0.5, -0.4, -0.5] };
/** Held up and turned over to be loaded, on top of how it is carried. */
const LOADED: Stand = { at: [-0.8, -0.8, -0.4], turn: [0.3, 0.35, -0.45] };
/** The left hand goes to and fro between these while it loads, in voxels of the weapon from its grip. */
const LOADING = { at: [-1.5, -5, -8], from: [-4, -24, 6], perSecond: 5.2 } as const satisfies Record<
  "at" | "from" | "perSecond",
  Spot | number
>;
/** The left fist beside a blade, and both hands of whoever holds nothing, in voxels from between the shoulders. */
const FREE_HAND: Spot = [-3.6, -4.4, -6];

/** From the shoulder to the middle of the fist, in voxels, and how much of that an arm can be stretched or bent. */
const ARM = { length: 8, least: 0.8, most: 1.18 } as const;
const DOWN = new Vector3(0, -1, 0);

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
    this.#weapon.rotation.order = "YXZ";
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
    this.#poseArms(weapon, motion);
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

  /** Puts the weapon where its bearer has it now, and lets both arms reach for it. */
  #poseArms(weapon: HandWeapon | null, motion: Motion): void {
    const carriage = weapon === null ? Carriage.long : carriageOf(weapon);
    this.#weapon.position.set(...spotAt(swing(carriage, "at"), motion.blow));
    this.#weapon.position.addScaledVector(new Vector3(...LOADED.at), motion.load);
    const turn = new Vector3(...spotAt(swing(carriage, "turn"), motion.blow));
    turn.addScaledVector(new Vector3(...LOADED.turn), motion.load);
    this.#weapon.rotation.set(turn.x, turn.y, turn.z);
    this.#weapon.updateMatrix();
    const grips = gripsOf(weapon ?? Weapon.garand);
    reach(this.#rightArm, new Vector3(...grips.right).applyMatrix4(this.#weapon.matrix));
    if (grips.left === null) {
      reach(this.#leftArm, new Vector3(...FREE_HAND));
      return;
    }
    const busy = 0.5 - 0.5 * Math.cos(motion.loading * LOADING.perSecond);
    const loading = new Vector3(...LOADING.at).lerp(new Vector3(...LOADING.from), busy);
    const left = new Vector3(...grips.left).lerp(loading, motion.load);
    reach(this.#leftArm, left.applyMatrix4(this.#weapon.matrix));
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

/** The way of a weapon in a blow. A butt is seen to land at once, as its bearer has swung it already. */
function swing(carriage: Carriage, kind: keyof Stand): Track {
  const [rest, struck] = [CARRIED[carriage][kind], STRUCK[carriage][kind]];
  return [
    [0, rest],
    carriage === Carriage.blade ? [0.12, RAISED[kind]] : [0.02, rest],
    [0.26, struck],
    [0.44, struck],
    [1, rest],
  ];
}

/** Points an arm from its shoulder at a place between the shoulders and beyond, in voxels. */
function reach(arm: Object3D, place: Vector3): void {
  const along = place.sub(arm.position);
  const distance = along.length();
  arm.quaternion.setFromUnitVectors(DOWN, along.divideScalar(distance));
  arm.scale.y = MathUtils.clamp(distance / ARM.length, ARM.least, ARM.most);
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
