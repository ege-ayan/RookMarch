import type { BreachKind } from "@rookmarch/shared/maps/game-map";
import type { Position } from "@rookmarch/shared/movement/collision";
import { ZombieAction, type ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { ZOMBIE_TRAITS } from "@rookmarch/shared/night/zombie-traits";
import { MathUtils, type Matrix4, type Object3D } from "three";

import { SOLDIER_VOXEL_METRES } from "../soldiers/soldier-model.ts";
import { act, swipeHeight } from "./zombie-acts.ts";
import { type Entry, enter } from "./zombie-entries.ts";
import { GAITS } from "./zombie-gaits.ts";
import { ZombieJoints } from "./zombie-joints.ts";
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
  /** Still has its door, or its plates. */
  isArmoured: boolean;
  /** How it came in, for as long as it does. */
  breach: BreachKind;
};

/** Whoever poses one is told where each part is. The matrices are only lent. */
export type Placing = (part: ZombiePart | "torso" | "hips" | "rightArm", at: Matrix4) => void;

const SINK = { seconds: 0.8, metres: 1.8 } as const;
/** The hips of one without legs are this far above the ground, in voxels. */
const CRAWLING_HIPS = 2.4;
/** How low the hips of one are that runs on its hands, in voxels. */
const PROWLING_HIPS = 8.4;
/** How thick one is that lies down, in voxels. */
const LYING_VOXELS = 2.2;
const STANDS: Entry = { ahead: 0, up: 0, fall: 0 };

/** Poses each of the dead in turn, so one rig is enough for all. */
export class ZombieRig {
  readonly #joints: ZombieJoints;

  constructor(joints: ZombieJoints = new ZombieJoints()) {
    this.#joints = joints;
  }

  pose(stance: Stance, body: Body, place: Placing): void {
    this.stand(stance, body);
    this.#joints.root.updateMatrixWorld();
    this.#place(body, place);
  }

  /** Turns the joints only. */
  stand(stance: Stance, body: Body): void {
    const { feet, yaw, fall, kind, action } = stance;
    const { root, hips } = this.#joints;
    const scale = ZOMBIE_TRAITS[kind].size * SOLDIER_VOXEL_METRES;
    hips.rotation.set(0, 0, 0);
    if (body.hasLegs) {
      this.#walk(stance);
    } else {
      this.#crawl(stance);
    }
    if (body.hasLegs && fall === 0) {
      act(this.#joints, stance);
    }
    const entry = fall === 0 ? this.#entry(stance) : STANDS;
    const tilt = fall === 0 ? entry.fall : fall;
    if (fall !== 0) {
      this.#lie(stance, Math.abs(fall));
    }
    const [x, y, z] = feet;
    const [aheadX, aheadZ] = [-Math.sin(yaw) * entry.ahead, -Math.cos(yaw) * entry.ahead];
    const sunk = action === ZombieAction.sink ? depthOf(stance) : 0;
    root.scale.setScalar(scale);
    root.position.set(x + aheadX, y + entry.up - sunk + Math.abs(tilt) * LYING_VOXELS * scale, z + aheadZ);
    root.rotation.set((tilt * Math.PI) / 2, yaw, 0);
  }

  #place(body: Body, place: Placing): void {
    const { torso, hips, head, jaw, left, right, legs } = this.#joints;
    place("torso", torso.matrixWorld);
    place("hips", hips.matrixWorld);
    if (body.hasHead) {
      place("head", head.matrixWorld);
      place("eyes", head.matrixWorld);
      place("helmet", head.matrixWorld);
      place("jaw", jaw.matrixWorld);
    }
    if (body.hasLeftArm) {
      place("arm", left.matrixWorld);
    }
    if (body.hasRightArm) {
      place("rightArm", right.matrixWorld);
    }
    for (const { hip, knee } of legs) {
      place(body.hasLegs ? "thigh" : "stump", hip.matrixWorld);
      if (body.hasLegs) {
        place("shin", knee.matrixWorld);
      }
    }
  }

  /** Where it is next to its feet: on its way in, or on the floor to beg. */
  #entry({ action, breach, age }: Stance): Entry {
    if (action === ZombieAction.plead) {
      return { ahead: 0, up: 0, fall: -1 };
    }
    return action === ZombieAction.rise ? enter(this.#joints, breach, age) : STANDS;
  }

  #walk({ kind, age, stride, effort, luck }: Stance): void {
    const { torso, head, jaw, left, right } = this.#joints;
    const { lean, arms, swing, legs, isOnAllFours = false, limps = 0, twitches = 0 } = GAITS[kind];
    const sway = Math.sin(stride * 0.5 + luck * 6);
    const [jerkX, jerkZ] = twitches === 0 ? [0, 0] : [jerkAt(age, luck) * twitches, jerkAt(age, luck + 0.5) * twitches];
    torso.rotation.set(-lean * (0.6 + 0.4 * effort), sway * 0.12, sway * 0.07);
    head.rotation.set(lean * 0.8 + jerkX, -sway * 0.16, (luck - 0.5) * 0.9 + jerkZ);
    jaw.rotation.x = -0.2 - 0.18 * Math.abs(Math.sin(age * 3 + luck * 9));
    const pump = Math.sin(stride) * swing * (0.3 + 0.7 * effort);
    left.rotation.set(arms - 0.25 + luck * 0.5 + pump, 0, -0.1 - luck * 0.16);
    right.rotation.set(arms + 0.25 - luck * 0.5 - pump, 0, 0.1 + (1 - luck) * 0.16);
    this.#joints.step(stride, effort * legs, 1 - limps * (0.4 + luck * 0.6));
    if (isOnAllFours) {
      this.#prowl(stride, effort);
    }
  }

  #prowl(stride: number, effort: number): void {
    const { hips, head, legs } = this.#joints;
    hips.position.y = PROWLING_HIPS + Math.abs(Math.sin(stride)) * 1.4 * effort;
    head.rotation.x = 1.15;
    for (const { side, hip, knee } of legs) {
      hip.rotation.x = 0.95 + side * Math.sin(stride) * 0.7 * effort;
      knee.rotation.x = -1.7 - side * Math.cos(stride) * 0.4 * effort;
    }
  }

  /** Without legs the arms drag the rest along. */
  #crawl({ action, age, stride, luck }: Stance): void {
    const { hips, torso, head, jaw, left, right, legs } = this.#joints;
    const pull = Math.sin(stride * 1.3);
    const raised = action === ZombieAction.swipe ? swipeHeight(age) : 0;
    hips.position.y = CRAWLING_HIPS;
    torso.rotation.set(-1.3 + raised * 0.5, pull * 0.2, 0);
    head.rotation.set(1.05, pull * -0.2, (luck - 0.5) * 0.6);
    jaw.rotation.x = -0.5;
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

/** How far it is already in the ground, in metres. */
function depthOf({ kind, age }: Stance): number {
  return SINK.metres * ZOMBIE_TRAITS[kind].size * MathUtils.smoothstep(age / SINK.seconds, 0, 1);
}

/** Still for a moment and then somewhere else, from -1 to 1, as no living neck would do it. */
function jerkAt(age: number, luck: number): number {
  const beat = Math.floor(age * 6 + luck * 17);
  const chance = Math.abs(Math.sin(beat * 12.9898 + luck * 78.233) * 43_758.5453) % 1;
  return chance > 0.6 ? (chance - 0.8) * 5 : 0;
}
