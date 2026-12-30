import type { Position } from "@rookmarch/shared/movement/collision";
import { Object3D } from "three";

/** Lengths between joints, in voxels. */
const THIGH_LENGTH = 7;
const SHIN_LENGTH = 6;
const TORSO_LENGTH = 10;
const SHOULDER = { across: 4, up: 9 } as const;
const HIP_ACROSS = 1.5;
const JAW: Position = [0, 1.7, 0.6];

type Leg = { side: -1 | 1; hip: Object3D; knee: Object3D };

/** All that can be bent about one of the dead. */
export class ZombieJoints {
  readonly root = new Object3D();
  readonly hips = joint(this.root);
  readonly torso = joint(this.hips);
  readonly head = joint(this.torso, 0, TORSO_LENGTH);
  readonly jaw = joint(this.head, ...JAW);
  readonly left = joint(this.torso, -SHOULDER.across, SHOULDER.up);
  readonly right = joint(this.torso, SHOULDER.across, SHOULDER.up);
  readonly legs: readonly [Leg, Leg] = [this.#leg(-1), this.#leg(1)];

  constructor() {
    this.root.rotation.order = "YXZ";
  }

  /** `limp` is how far the right leg still swings next to the left one. */
  step(stride: number, swing: number, limp: number): void {
    let height = 0;
    for (const { side, hip, knee } of this.legs) {
      const share = side > 0 ? limp : 1;
      const thigh = side * Math.sin(stride) * 0.75 * swing * share + 0.08;
      const bend = Math.max(0, side * Math.cos(stride)) * 1.1 * swing * share + 0.12;
      hip.rotation.x = thigh;
      knee.rotation.x = -bend;
      height = Math.max(height, THIGH_LENGTH * Math.cos(thigh) + SHIN_LENGTH * Math.cos(thigh - bend));
    }
    this.hips.position.y = height;
  }

  /** Bends the knees. 1 is as low as it gets. */
  fold(depth: number): void {
    for (const { hip, knee } of this.legs) {
      hip.rotation.x = 1.5 * depth;
      knee.rotation.x = -2.2 * depth;
    }
    this.hips.position.y = THIGH_LENGTH * Math.cos(1.5 * depth) + SHIN_LENGTH * Math.cos(0.7 * depth);
  }

  #leg(side: -1 | 1): Leg {
    const hip = joint(this.hips, side * HIP_ACROSS);
    return { side, hip, knee: joint(hip, 0, -THIGH_LENGTH) };
  }
}

function joint(parent: Object3D, x = 0, y = 0, z = 0): Object3D {
  const object = new Object3D();
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}
