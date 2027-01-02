import { ZombieAction } from "@rookmarch/shared/night/zombie-kinds";
import { ZOMBIE_TRAITS } from "@rookmarch/shared/night/zombie-traits";
import { MathUtils, type Object3D } from "three";

import { SOLDIER_VOXEL_METRES } from "../soldiers/soldier-model.ts";
import type { Body, Stance } from "./shown-zombie.ts";
import { act, swipeHeight } from "./zombie-acts.ts";
import { GAITS } from "./zombie-gaits.ts";
import type { ZombieJoints } from "./zombie-joints.ts";

/** How long it takes one to come out of the ground, and from how deep, in metres. */
const GRAVE = { seconds: 1, metres: 1.8 } as const;
/** The hips of one without legs are this far above the ground, in voxels. */
const CRAWLING_HIPS = 2.4;
/** How thick one is that lies down, in voxels. */
const LYING_VOXELS = 2.2;

/** Turns the joints of each of the dead in turn, so one rig is enough for all. */
export class ZombieRig {
  readonly #joints: ZombieJoints;

  constructor(joints: ZombieJoints) {
    this.#joints = joints;
  }

  stand(stance: Stance, body: Body): void {
    const { feet, yaw, fall, kind } = stance;
    const { root } = this.#joints;
    const scale = ZOMBIE_TRAITS[kind].size * SOLDIER_VOXEL_METRES;
    if (body.hasLegs) {
      this.#walk(stance);
    } else {
      this.#crawl(stance);
    }
    if (body.hasLegs && fall === 0) {
      act(this.#joints, stance);
    }
    const lying = Math.abs(fall);
    if (fall !== 0) {
      this.#lie(stance, lying);
    }
    const [x, y, z] = feet;
    root.scale.setScalar(scale);
    root.position.set(x, y - depthOf(stance) + lying * LYING_VOXELS * scale, z);
    root.rotation.set((fall * Math.PI) / 2, yaw, 0);
  }

  #walk({ kind, age, stride, effort, luck }: Stance): void {
    const { torso, head, left, right } = this.#joints;
    const { lean, arms, swing, legs, limps = 0, twitches = 0 } = GAITS[kind];
    const sway = Math.sin(stride * 0.5 + luck * 6);
    const [jerkX, jerkZ] = twitches === 0 ? [0, 0] : [jerkAt(age, luck) * twitches, jerkAt(age, luck + 0.5) * twitches];
    torso.rotation.set(-lean * (0.6 + 0.4 * effort), sway * 0.12, sway * 0.07);
    head.rotation.set(lean * 0.8 + jerkX, -sway * 0.16, (luck - 0.5) * 0.9 + jerkZ);
    const pump = Math.sin(stride) * swing * (0.3 + 0.7 * effort);
    left.rotation.set(arms - 0.25 + luck * 0.5 + pump, 0, -0.1 - luck * 0.16);
    right.rotation.set(arms + 0.25 - luck * 0.5 - pump, 0, 0.1 + (1 - luck) * 0.16);
    this.#joints.step(stride, effort * legs, 1 - limps * (0.4 + luck * 0.6));
  }

  /** Without legs the arms drag the rest along. */
  #crawl({ action, age, stride, luck }: Stance): void {
    const { hips, torso, head, left, right, legs } = this.#joints;
    const pull = Math.sin(stride * 1.3);
    const raised = action === ZombieAction.swipe ? swipeHeight(age) : 0;
    hips.position.y = CRAWLING_HIPS;
    torso.rotation.set(-1.3 + raised * 0.5, pull * 0.2, 0);
    head.rotation.set(1.05, pull * -0.2, (luck - 0.5) * 0.6);
    left.rotation.set(2.6 + pull * 0.55 + raised * 0.4, 0, -0.3);
    right.rotation.set(2.6 - pull * 0.55 + raised * 0.4, 0, 0.3);
    for (const { hip } of legs) {
      hip.rotation.x = -1.35;
    }
  }

  /** Lets go of everything, each in its own way. */
  #lie({ luck, fall }: Stance, lying: number): void {
    const { torso, head, left, right, legs } = this.#joints;
    const towards = (object: Object3D, x: number, y: number, z: number): void => {
      object.rotation.x = MathUtils.lerp(object.rotation.x, x, lying);
      object.rotation.y = MathUtils.lerp(object.rotation.y, y, lying);
      object.rotation.z = MathUtils.lerp(object.rotation.z, z, lying);
    };
    towards(torso, 0, 0, (luck - 0.5) * 0.35);
    towards(head, fall < 0 ? 0.2 : -0.1, (luck - 0.5) * 1.6, 0);
    towards(left, luck * 0.5, 0, -0.5 - luck * 1.6);
    towards(right, 0.4 - luck * 0.4, 0, 0.4 + (1 - luck) * 1.9);
    for (const { side, hip, knee } of legs) {
      towards(hip, fall < 0 ? -0.05 : 0.12 * luck, 0, side * (0.1 + luck * 0.3));
      towards(knee, side > 0 ? -0.5 * luck : -0.1, 0, 0);
    }
  }
}

/** How far it is still in the ground, in metres. */
function depthOf({ action, age, fall }: Stance): number {
  const isRising = action === ZombieAction.rise && fall === 0;
  return isRising ? GRAVE.metres * (1 - MathUtils.smoothstep(age / GRAVE.seconds, 0, 1)) : 0;
}

/** Still for a moment and then somewhere else, from -1 to 1, as no living neck would do it. */
function jerkAt(age: number, luck: number): number {
  const beat = Math.floor(age * 6 + luck * 17);
  const chance = Math.abs(Math.sin(beat * 12.9898 + luck * 78.233) * 43_758.5453) % 1;
  return chance > 0.6 ? (chance - 0.8) * 5 : 0;
}
