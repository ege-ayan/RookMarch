import type { Position } from "@rookmarch/shared/movement/collision";
import { type Matrix4, Object3D, Vector3 } from "three";

import { joint } from "../scene/soldiers/joint.ts";
import { Limb } from "../scene/soldiers/limbs.ts";
import {
  FOOT_HEIGHT,
  FOREARM_LENGTH,
  HIP_ACROSS,
  SHIN_LENGTH,
  SHOULDER,
  SOLDIER_VOXEL_METRES,
  THIGH_LENGTH,
  TORSO_LENGTH,
  UPPER_ARM_LENGTH,
} from "../scene/soldiers/soldier-model.ts";
import type { FigurePart } from "./figure-models.ts";
import type { Pose } from "./figure-pose.ts";

/** Somebody in a frame. */
export type ShownFigure = {
  place: Position;
  yaw: number;
  /** Next to an ordinary person. */
  size: number;
  pose: Pose;
  /** How far the mouth is open and the lids are down, from 0 to 1. */
  mouth: number;
  lids: number;
};

type Placing = (part: FigurePart, at: Matrix4) => void;

const MOUTH_OPENS = 0.75;
const LIDS_RISE = 1.1;
const KNEES = new Vector3(0, 0.15, -1);

/** One figure after the other takes the joints of this. */
export class FigureRig {
  readonly #root = new Object3D();
  readonly #hips = joint(this.#root);
  readonly #torso = joint(this.#hips);
  readonly #head = joint(this.#torso, 0, TORSO_LENGTH, 0);
  readonly #mouth = joint(this.#head);
  readonly #lids = joint(this.#head);
  readonly #left = new Limb(this.#root, [UPPER_ARM_LENGTH, FOREARM_LENGTH]);
  readonly #right = new Limb(this.#root, [UPPER_ARM_LENGTH, FOREARM_LENGTH]);
  readonly #leftLeg = new Limb(this.#root, [THIGH_LENGTH, SHIN_LENGTH]);
  readonly #rightLeg = new Limb(this.#root, [THIGH_LENGTH, SHIN_LENGTH]);
  readonly #leftFoot = joint(this.#root);
  readonly #rightFoot = joint(this.#root);
  readonly #from = new Vector3();
  readonly #to = new Vector3();
  readonly #pole = new Vector3();

  constructor() {
    this.#torso.rotation.order = "YXZ";
    this.#head.rotation.order = "YXZ";
  }

  pose({ place, yaw, size, pose, mouth, lids }: ShownFigure, put: Placing): void {
    this.#root.position.set(...place);
    this.#root.rotation.y = yaw;
    this.#root.scale.setScalar(SOLDIER_VOXEL_METRES * size);
    this.#hips.position.set(...inVoxels(pose.hips));
    this.#torso.rotation.set(-pose.lean, pose.twist, pose.sway);
    this.#head.rotation.set(-pose.nod, pose.turn, pose.tilt);
    this.#mouth.position.y = -mouth * MOUTH_OPENS;
    this.#lids.position.y = (1 - lids) * LIDS_RISE;
    this.#hips.updateMatrix();
    this.#torso.updateMatrix();
    this.#reach(this.#left, -1, pose.left);
    this.#reach(this.#right, 1, pose.right);
    this.#step(this.#leftLeg, this.#leftFoot, -1, pose);
    this.#step(this.#rightLeg, this.#rightFoot, 1, pose);
    this.#root.updateMatrixWorld(true);

    put("hips", this.#hips.matrixWorld);
    put("torso", this.#torso.matrixWorld);
    put("head", this.#head.matrixWorld);
    put("mouth", this.#mouth.matrixWorld);
    if (lids > 0) {
      put("lids", this.#lids.matrixWorld);
    }
    for (const arm of [this.#left, this.#right]) {
      put("upperArm", arm.upper.matrixWorld);
      put("forearm", arm.lower.matrixWorld);
    }
    for (const leg of [this.#leftLeg, this.#rightLeg]) {
      put("thigh", leg.upper.matrixWorld);
      put("shin", leg.lower.matrixWorld);
    }
    put("foot", this.#leftFoot.matrixWorld);
    put("foot", this.#rightFoot.matrixWorld);
  }

  #reach(arm: Limb, side: 1 | -1, hand: Position): void {
    this.#from
      .set(side * SHOULDER.across, SHOULDER.up, 0)
      .applyMatrix4(this.#torso.matrix)
      .applyMatrix4(this.#hips.matrix);
    this.#pole.set(side * 0.7, -1, 0.5);
    arm.reach(this.#from, this.#to.set(...inVoxels(hand)), this.#pole);
  }

  #step(leg: Limb, sole: Object3D, side: 1 | -1, { hips, leftFoot, rightFoot }: Pose): void {
    const [x, y, z] = inVoxels(side === -1 ? leftFoot : rightFoot);
    const [hipX, hipY, hipZ] = inVoxels(hips);
    this.#from.set(hipX + side * HIP_ACROSS, hipY, hipZ);
    leg.reach(this.#from, this.#to.set(x, y + FOOT_HEIGHT, z), KNEES);
    sole.position.set(x, y + FOOT_HEIGHT, z);
    // Heels up while a foot is off the ground.
    sole.rotation.x = y > 0.2 && y !== FOOT_HEIGHT ? -Math.min(0.7, y * 0.12) : 0;
  }
}

function inVoxels([x, y, z]: Position): Position {
  return [x / SOLDIER_VOXEL_METRES, y / SOLDIER_VOXEL_METRES, z / SOLDIER_VOXEL_METRES];
}
