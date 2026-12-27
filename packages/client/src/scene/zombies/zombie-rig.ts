import type { Position } from "@rookmarch/shared/movement/collision";
import { ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { MathUtils, type Matrix4, Object3D } from "three";

import {
  HIP_ACROSS,
  SHIN_LENGTH,
  SHOULDER,
  SOLDIER_VOXEL_METRES,
  THIGH_LENGTH,
  TORSO_LENGTH,
} from "../soldiers/soldier-model.ts";
import type { ZombiePart } from "./zombie-model.ts";

/** What is left of one of the dead. */
export type Body = { hasHead: boolean; hasLeftArm: boolean; hasRightArm: boolean; hasLegs: boolean };

/** How one of the dead stands or lies. */
export type Stance = {
  feet: Position;
  yaw: number;
  kind: ZombieKind;
  action: ZombieAction;
  /** How long it has been busy with that, in seconds. */
  age: number;
  /** In radians. Goes on with every step. */
  stride: number;
  /** 0 is standing and 1 is as fast as it goes. */
  effort: number;
  /** 0 is up, 1 is on its back and -1 on its face. */
  fall: number;
  /** From 0 to 1. Makes each a little different. */
  luck: number;
};

/** Whoever poses one is told where each part is. The matrices are only lent. */
export type Placing = (part: ZombiePart | "torso" | "helmet", at: Matrix4) => void;

/** How long the arms go up before they come down, and how long all of it takes, in seconds. */
const SWIPE = { up: 0.5, over: 0.85 } as const;
const RISE_SECONDS = 1.3;
/** How deep one stands in the ground before it comes out, in metres. */
const GRAVE_METRES = 1.8;
/** The hips of one without legs are this far above the ground, in voxels. */
const CRAWLING_HIPS = 2.4;
const JAW: Position = [0, 1.7, 0.6];

/** How each kind carries itself: how far it leans, and how high its arms are, in radians. */
const GAIT: Readonly<Record<ZombieKind, { lean: number; arms: number; swing: number; legs: number }>> = {
  [ZombieKind.shambler]: { lean: 0.24, arms: 0.5, swing: 0.16, legs: 0.42 },
  [ZombieKind.jogger]: { lean: 0.36, arms: 1.35, swing: 0.2, legs: 0.7 },
  [ZombieKind.sprinter]: { lean: 0.55, arms: 0.9, swing: 0.95, legs: 1 },
};

/** The joints of one of the dead. Posed for each in turn, so one rig is enough for all. */
export class ZombieRig {
  readonly #root = new Object3D();
  readonly #hips = joint(this.#root);
  readonly #torso = joint(this.#hips);
  readonly #head = joint(this.#torso, 0, TORSO_LENGTH);
  readonly #jaw = joint(this.#head, ...JAW);
  readonly #arms = {
    left: joint(this.#torso, -SHOULDER.across, SHOULDER.up),
    right: joint(this.#torso, SHOULDER.across, SHOULDER.up),
  };
  readonly #legs = ([-1, 1] as const).map((side) => {
    const hip = joint(this.#hips, side * HIP_ACROSS);
    return { side, hip, knee: joint(hip, 0, -THIGH_LENGTH) };
  });

  constructor() {
    this.#root.rotation.order = "YXZ";
    this.#root.scale.setScalar(SOLDIER_VOXEL_METRES);
  }

  pose(stance: Stance, body: Body, place: Placing): void {
    const { feet, yaw, fall } = stance;
    const [x, y, z] = feet;
    const lying = Math.abs(fall);
    this.#root.position.set(x, y - this.#depth(stance) + lying * 2.2 * SOLDIER_VOXEL_METRES, z);
    this.#root.rotation.set((fall * Math.PI) / 2, yaw, 0);
    this.#hips.rotation.set(0, 0, 0);
    if (body.hasLegs) {
      this.#walk(stance);
    } else {
      this.#crawl(stance);
    }
    if (lying > 0) {
      this.#lie(stance, lying);
    }
    this.#root.updateMatrixWorld();
    this.#place(body, place);
  }

  #place(body: Body, place: Placing): void {
    place("torso", this.#torso.matrixWorld);
    if (body.hasHead) {
      place("head", this.#head.matrixWorld);
      place("eyes", this.#head.matrixWorld);
      place("helmet", this.#head.matrixWorld);
      place("jaw", this.#jaw.matrixWorld);
    }
    if (body.hasLeftArm) {
      place("arm", this.#arms.left.matrixWorld);
    }
    if (body.hasRightArm) {
      place("arm", this.#arms.right.matrixWorld);
    }
    for (const { hip, knee } of this.#legs) {
      place(body.hasLegs ? "thigh" : "stump", hip.matrixWorld);
      if (body.hasLegs) {
        place("shin", knee.matrixWorld);
      }
    }
  }

  /** How far it is still in the ground, in metres. */
  #depth({ action, age }: Stance): number {
    return action === ZombieAction.rise ? GRAVE_METRES * (1 - MathUtils.smoothstep(age / RISE_SECONDS, 0, 1)) : 0;
  }

  #walk(stance: Stance): void {
    const { kind, action, age, stride, effort, luck } = stance;
    const { lean, arms, swing, legs } = GAIT[kind];
    const sway = Math.sin(stride * 0.5 + luck * 6);
    this.#torso.rotation.set(-lean * (0.6 + 0.4 * effort), sway * 0.12, sway * 0.07);
    this.#head.rotation.set(lean * 0.8, -sway * 0.16, (luck - 0.5) * 0.9);
    this.#jaw.rotation.x = -0.2 - 0.18 * Math.abs(Math.sin(age * 3 + luck * 9));
    const pump = Math.sin(stride) * swing * (0.3 + 0.7 * effort);
    this.#arms.left.rotation.set(arms - 0.25 + luck * 0.5 + pump, 0, -0.1 - luck * 0.16);
    this.#arms.right.rotation.set(arms + 0.25 - luck * 0.5 - pump, 0, 0.1 + (1 - luck) * 0.16);
    this.#step(stride, effort * legs, kind === ZombieKind.shambler ? 0.45 + luck * 0.4 : 1);
    this.#act(action, age, stride);
  }

  /** `limp` is how far the right leg still swings next to the left one. */
  #step(stride: number, swing: number, limp: number): void {
    let height = 0;
    for (const { side, hip, knee } of this.#legs) {
      const share = side > 0 ? limp : 1;
      const thigh = side * Math.sin(stride) * 0.75 * swing * share + 0.08;
      const bend = Math.max(0, side * Math.cos(stride)) * 1.1 * swing * share + 0.12;
      hip.rotation.x = thigh;
      knee.rotation.x = -bend;
      height = Math.max(height, THIGH_LENGTH * Math.cos(thigh) + SHIN_LENGTH * Math.cos(thigh - bend));
    }
    this.#hips.position.y = height;
  }

  /** What an action changes about the walk. */
  #act(action: ZombieAction, age: number, stride: number): void {
    const { left, right } = this.#arms;
    switch (action) {
      case ZombieAction.walk:
        break;
      case ZombieAction.swipe: {
        const raised = swipeHeight(age);
        left.rotation.set(1 + raised * 1.7, 0, 0.25);
        right.rotation.set(0.8 + raised * 2, 0, -0.25);
        this.#torso.rotation.x = 0.12 * raised - 0.5 * (1 - raised);
        this.#jaw.rotation.x = -0.75;
        break;
      }
      case ZombieAction.climb: {
        const reach = Math.sin(age * 7);
        left.rotation.set(2.5 + reach * 0.5, 0, 0);
        right.rotation.set(2.5 - reach * 0.5, 0, 0);
        this.#torso.rotation.x = -0.15;
        this.#step(age * 7, 1, 1);
        break;
      }
      case ZombieAction.stagger: {
        const shaken = Math.sin(Math.min(1, age / 0.3) * Math.PI);
        left.rotation.set(0.7 + shaken * 0.5, 0, -0.9 * shaken);
        right.rotation.set(0.5, 0, 1.1 * shaken);
        this.#torso.rotation.set(0.4 * shaken, shaken * 0.4, 0);
        this.#head.rotation.x = 0.5 * shaken;
        break;
      }
      case ZombieAction.rise: {
        const claw = Math.sin(age * 11 + stride);
        left.rotation.set(2.6 + claw * 0.3, 0, -0.2);
        right.rotation.set(2.7 - claw * 0.3, 0, 0.2);
        this.#jaw.rotation.x = -0.6;
        break;
      }
    }
  }

  /** Without legs the arms drag the rest along. */
  #crawl({ action, age, stride, luck }: Stance): void {
    const pull = Math.sin(stride * 1.3);
    const raised = action === ZombieAction.swipe ? swipeHeight(age) : 0;
    this.#hips.position.y = CRAWLING_HIPS;
    this.#torso.rotation.set(-1.3 + raised * 0.5, pull * 0.2, 0);
    this.#head.rotation.set(1.05, pull * -0.2, (luck - 0.5) * 0.6);
    this.#jaw.rotation.x = -0.5;
    this.#arms.left.rotation.set(2.6 + pull * 0.55 + raised * 0.4, 0, -0.3);
    this.#arms.right.rotation.set(2.6 - pull * 0.55 + raised * 0.4, 0, 0.3);
    for (const { hip } of this.#legs) {
      hip.rotation.x = -1.35;
    }
  }

  /** Lets go of everything, each in its own way. */
  #lie({ luck, fall }: Stance, lying: number): void {
    const towards = (object: Object3D, x: number, y: number, z: number): void => {
      object.rotation.x = MathUtils.lerp(object.rotation.x, x, lying);
      object.rotation.y = MathUtils.lerp(object.rotation.y, y, lying);
      object.rotation.z = MathUtils.lerp(object.rotation.z, z, lying);
    };
    towards(this.#torso, 0, 0, (luck - 0.5) * 0.35);
    towards(this.#head, fall < 0 ? 0.2 : -0.1, (luck - 0.5) * 1.6, 0);
    towards(this.#arms.left, luck * 0.5, 0, -0.5 - luck * 1.6);
    towards(this.#arms.right, 0.4 - luck * 0.4, 0, 0.4 + (1 - luck) * 1.9);
    for (const { side, hip, knee } of this.#legs) {
      towards(hip, fall < 0 ? -0.05 : 0.12 * luck, 0, side * (0.1 + luck * 0.3));
      towards(knee, side > 0 ? -0.5 * luck : -0.1, 0, 0);
    }
  }
}

/** How high the arms are in a blow: 1 just before they come down. */
function swipeHeight(age: number): number {
  const { up, over } = SWIPE;
  return age < up ? MathUtils.smoothstep(age / up, 0, 1) : 1 - Math.min(1, (age - up) / ((over - up) * 0.35));
}

function joint(parent: Object3D, x = 0, y = 0, z = 0): Object3D {
  const object = new Object3D();
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}
