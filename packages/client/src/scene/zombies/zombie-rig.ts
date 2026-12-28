import type { Position } from "@rookmarch/shared/movement/collision";
import { ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { ZOMBIE_TRAITS } from "@rookmarch/shared/night/zombie-traits";
import { MathUtils, type Matrix4, Object3D } from "three";

import { SOLDIER_VOXEL_METRES } from "../soldiers/soldier-model.ts";
import { GAITS, type Gait } from "./zombie-gaits.ts";
import type { ZombiePart } from "./zombie-model.ts";

/** Lengths between joints, in voxels. */
const THIGH_LENGTH = 7;
const SHIN_LENGTH = 6;
const TORSO_LENGTH = 10;
const SHOULDER = { across: 4, up: 9 } as const;
const HIP_ACROSS = 1.5;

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
};

/** Whoever poses one is told where each part is. The matrices are only lent. */
export type Placing = (part: ZombiePart | "torso" | "helmet" | "hips" | "rightArm", at: Matrix4) => void;

/** How long the arms go up before they come down, and how long all of it takes, in seconds. */
const SWIPE = { up: 0.5, over: 0.85 } as const;
const RISE_SECONDS = 1.3;
const SINK_SECONDS = 0.8;
/** When what it has lifted comes down on the ground, when its breath begins, and when it lets go of what it throws. */
const LANDS_SECONDS = 1;
const INHALES_SECONDS = 0.65;
const THROWS_SECONDS = 0.62;
/** How deep one stands in the ground before it comes out, in metres. */
const GRAVE_METRES = 1.8;
/** The hips of one without legs are this far above the ground, in voxels. */
const CRAWLING_HIPS = 2.4;
/** How low the hips of one are that runs on its hands, in voxels. */
const PROWLING_HIPS = 8.4;
/** When a gun of the dead goes off after it has begun to aim, in seconds. */
const FIRED_SECONDS = 1.3;
/** How long a leaper crouches before it flies, in seconds. */
const CROUCH_SECONDS = 0.55;
const JAW: Position = [0, 1.7, 0.6];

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
  }

  pose(stance: Stance, body: Body, place: Placing): void {
    const { feet, yaw, fall } = stance;
    const [x, y, z] = feet;
    const lying = Math.abs(fall);
    const scale = ZOMBIE_TRAITS[stance.kind].size * SOLDIER_VOXEL_METRES;
    this.#root.scale.setScalar(scale);
    this.#root.position.set(x, y - this.#depth(stance) + lying * 2.2 * scale, z);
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
    place("hips", this.#hips.matrixWorld);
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
      place("rightArm", this.#arms.right.matrixWorld);
    }
    for (const { hip, knee } of this.#legs) {
      place(body.hasLegs ? "thigh" : "stump", hip.matrixWorld);
      if (body.hasLegs) {
        place("shin", knee.matrixWorld);
      }
    }
  }

  /** How far it is still in the ground, in metres. */
  #depth({ kind, action, age }: Stance): number {
    if (action === ZombieAction.sink) {
      return GRAVE_METRES * ZOMBIE_TRAITS[kind].size * MathUtils.smoothstep(age / SINK_SECONDS, 0, 1);
    }
    const isRising = action === ZombieAction.rise;
    return isRising ? GRAVE_METRES * (1 - MathUtils.smoothstep(age / RISE_SECONDS, 0, 1)) : 0;
  }

  #walk(stance: Stance): void {
    const { kind, action, age, stride, effort, luck } = stance;
    const gait = GAITS[kind];
    const { lean, arms, swing, legs } = gait;
    const sway = Math.sin(stride * 0.5 + luck * 6);
    this.#torso.rotation.set(-lean * (0.6 + 0.4 * effort), sway * 0.12, sway * 0.07);
    this.#head.rotation.set(lean * 0.8, -sway * 0.16, (luck - 0.5) * 0.9);
    this.#jaw.rotation.x = -0.2 - 0.18 * Math.abs(Math.sin(age * 3 + luck * 9));
    const pump = Math.sin(stride) * swing * (0.3 + 0.7 * effort);
    this.#arms.left.rotation.set(arms - 0.25 + luck * 0.5 + pump, 0, -0.1 - luck * 0.16);
    this.#arms.right.rotation.set(arms + 0.25 - luck * 0.5 - pump, 0, 0.1 + (1 - luck) * 0.16);
    this.#step(stride, effort * legs, kind === ZombieKind.shambler ? 0.45 + luck * 0.4 : 1);
    this.#carry(gait, stride, effort);
    this.#act(action, age, stride);
  }

  /** For those that do not go on two legs. */
  #carry({ isOnAllFours, isCarried }: Gait, stride: number, effort: number): void {
    if (isOnAllFours === true) {
      this.#hips.position.y = PROWLING_HIPS + Math.abs(Math.sin(stride)) * 1.4 * effort;
      this.#head.rotation.x = 1.15;
      for (const { side, hip, knee } of this.#legs) {
        hip.rotation.x = 0.95 + side * Math.sin(stride) * 0.7 * effort;
        knee.rotation.x = -1.7 - side * Math.cos(stride) * 0.4 * effort;
      }
    }
    if (isCarried === true) {
      // Up and down, as a horse on a pole goes.
      this.#hips.position.y += 1.6 + Math.sin(stride * 1.2) * 1.4 * effort;
      this.#hips.rotation.x = Math.cos(stride * 1.2) * 0.12 * effort;
      for (const { side, hip, knee } of this.#legs) {
        hip.rotation.set(0.7, 0, side * 0.5);
        knee.rotation.x = -1;
      }
    }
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
      case ZombieAction.howl:
        this.#crank(age);
        break;
      case ZombieAction.swell:
        this.#swell(age);
        break;
      case ZombieAction.leap:
        this.#leap(age);
        break;
      case ZombieAction.pin:
        this.#kneel(age);
        break;
      case ZombieAction.stamp:
        this.#scrape(age);
        break;
      case ZombieAction.charge:
        left.rotation.set(-0.7, 0, -0.35);
        right.rotation.set(-0.5, 0, 0.35);
        this.#torso.rotation.set(-0.95, 0, 0);
        this.#head.rotation.x = 0.6;
        this.#step(stride * 0.8, 1, 1);
        break;
      case ZombieAction.stunned:
        left.rotation.set(0.1, 0, -0.2);
        right.rotation.set(0.1, 0, 0.2);
        this.#torso.rotation.set(-0.3 + 0.12 * Math.sin(age * 3), 0, 0.2 * Math.sin(age * 2.2));
        this.#head.rotation.set(-0.5, 0.5 * Math.sin(age * 4), 0.3 * Math.cos(age * 4));
        this.#jaw.rotation.x = -0.7;
        break;
      case ZombieAction.aim:
        left.rotation.set(1.3, 0, 0.5);
        right.rotation.set(1.52 + 0.7 * recoilAt(age), 0, 0);
        this.#torso.rotation.set(0.1 * recoilAt(age), 0, 0);
        this.#head.rotation.set(0, 0, 0);
        break;
      case ZombieAction.slam:
        this.#slam(age);
        break;
      case ZombieAction.breathe:
        this.#breathe(age);
        break;
      case ZombieAction.sink:
        left.rotation.set(2.9, 0, -0.15);
        right.rotation.set(2.9, 0, 0.15);
        this.#torso.rotation.set(-0.1, age * 5, 0);
        break;
      case ZombieAction.cast: {
        const trembling = Math.sin(age * 24) * 0.06;
        left.rotation.set(2.1 + trembling, 0, -0.75);
        right.rotation.set(2.1 - trembling, 0, 0.75);
        this.#torso.rotation.set(0.24, 0, 0);
        this.#head.rotation.set(0.4, 0, 0);
        this.#jaw.rotation.x = -0.7;
        break;
      }
      case ZombieAction.weep:
        this.#weep(age);
        break;
      case ZombieAction.hurl:
        this.#hurl(age);
        break;
      case ZombieAction.dance:
        this.#dance(age);
        break;
    }
  }

  /** Lifts both fists as high as they go, and drops everything on the ground. */
  #slam(age: number): void {
    const { left, right } = this.#arms;
    const raised = MathUtils.smoothstep(age / (LANDS_SECONDS * 0.8), 0, 1);
    const dropped = MathUtils.smoothstep((age - LANDS_SECONDS * 0.85) / (LANDS_SECONDS * 0.15), 0, 1);
    const height = 3 * raised - 2.2 * dropped;
    left.rotation.set(height, 0, 0.3);
    right.rotation.set(height, 0, -0.3);
    this.#torso.rotation.set(0.35 * raised - 1.3 * dropped, 0, 0);
    this.#head.rotation.set(0.3 + 0.4 * dropped, 0, 0);
    this.#jaw.rotation.x = -0.8;
    if (dropped > 0) {
      this.#fold(0.45 * dropped);
    }
  }

  /** Leans back for air, and then lets it all out from one side to the other. */
  #breathe(age: number): void {
    const { left, right } = this.#arms;
    const isOut = age > INHALES_SECONDS;
    const shiver = isOut ? Math.sin(age * 40) * 0.03 : 0;
    const drawn = Math.min(1, age / INHALES_SECONDS);
    this.#torso.rotation.set(isOut ? -0.35 : 0.4 * drawn, isOut ? Math.sin(age * 2.6) * 0.3 : 0, 0);
    this.#head.rotation.set((isOut ? 0.25 : 0.4) + shiver, 0, 0);
    this.#jaw.rotation.x = isOut ? -1 : -0.2;
    left.rotation.set(-0.4, 0, -0.7 - shiver);
    right.rotation.set(-0.4, 0, 0.7 + shiver);
  }

  /** Sits on the ground with its face in its hands. */
  #weep(age: number): void {
    const { left, right } = this.#arms;
    const sob = Math.max(0, Math.sin(age * 2.4)) * Math.sin(age * 17) * 0.06;
    this.#fold(1);
    this.#torso.rotation.set(-0.75 + sob, 0, 0);
    this.#head.rotation.set(-0.35 + sob * 2, 0, 0);
    left.rotation.set(2.25 + sob, 0, 0.45);
    right.rotation.set(2.25 + sob, 0, -0.45);
  }

  #hurl(age: number): void {
    const { left, right } = this.#arms;
    const drawn = MathUtils.smoothstep(age / (THROWS_SECONDS * 0.75), 0, 1);
    const thrown = MathUtils.smoothstep((age - THROWS_SECONDS * 0.8) / (THROWS_SECONDS * 0.35), 0, 1);
    right.rotation.set(3.4 * drawn - 2.4 * thrown, 0, 0.3 * drawn);
    left.rotation.set(1.3 * drawn - 0.9 * thrown, 0, -0.2);
    this.#torso.rotation.set(0.35 * drawn - 0.85 * thrown, -0.5 * drawn + 0.9 * thrown, 0);
    this.#head.rotation.set(0.2 * thrown, 0, 0);
    this.#jaw.rotation.x = -0.2 - 0.8 * thrown;
  }

  /** It would rather not. */
  #dance(age: number): void {
    const { left, right } = this.#arms;
    const beat = age * 7.4;
    left.rotation.set(1.6 + Math.sin(beat) * 1.2, 0, -0.5);
    right.rotation.set(1.6 - Math.sin(beat) * 1.2, 0, 0.5);
    this.#torso.rotation.set(0.08, Math.sin(beat * 0.5) * 0.5, Math.sin(beat) * 0.16);
    this.#head.rotation.set(0.1, Math.sin(beat) * 0.4, 0);
    this.#step(beat, 0.8, 1);
    this.#hips.position.y += Math.abs(Math.sin(beat)) * 1.8;
  }

  /** Turns the handle on its back, and howls along. */
  #crank(age: number): void {
    const { left, right } = this.#arms;
    right.rotation.set(-0.7 + 0.45 * Math.cos(age * 10), 0, 0.35 + 0.3 * Math.sin(age * 10));
    left.rotation.set(2.5, 0, -0.4 + 0.1 * Math.sin(age * 5));
    this.#torso.rotation.set(0.18, 0.06 * Math.sin(age * 10), 0);
    this.#head.rotation.set(0.55, 0, 0);
    this.#jaw.rotation.x = -0.8;
  }

  #swell(age: number): void {
    const { left, right } = this.#arms;
    const shiver = 0.08 * Math.sin(age * 46);
    left.rotation.set(0.5, 0, -1 - age * 0.5 + shiver);
    right.rotation.set(0.5, 0, 1 + age * 0.5 + shiver);
    this.#torso.rotation.set(0.3 + shiver, 0, 0);
    this.#head.rotation.set(0.5, shiver * 2, 0);
    this.#jaw.rotation.x = -0.9;
  }

  /** Crouches like a cat, and then flies with its hands first. */
  #leap(age: number): void {
    const { left, right } = this.#arms;
    if (age < CROUCH_SECONDS) {
      this.#fold(0.9);
      this.#torso.rotation.set(-1, 0, 0);
      this.#head.rotation.set(0.9, 0, 0);
      left.rotation.set(0.6, 0, -0.5);
      right.rotation.set(0.6, 0, 0.5);
      return;
    }
    this.#torso.rotation.set(-1.15, 0, 0);
    this.#head.rotation.set(0.95, 0, 0);
    this.#jaw.rotation.x = -0.9;
    left.rotation.set(2.7, 0, -0.35);
    right.rotation.set(2.7, 0, 0.35);
    for (const { side, hip, knee } of this.#legs) {
      hip.rotation.x = -0.9 + side * 0.25;
      knee.rotation.x = -0.5;
    }
  }

  /** On top of somebody, tearing at them. */
  #kneel(age: number): void {
    const { left, right } = this.#arms;
    this.#fold(1);
    const tear = Math.sin(age * 13);
    this.#torso.rotation.set(-1.05, tear * 0.15, 0);
    this.#head.rotation.set(0.5 + tear * 0.2, -tear * 0.3, 0);
    this.#jaw.rotation.x = -0.45 - tear * 0.4;
    left.rotation.set(1.3 + tear * 0.7, 0, 0.1);
    right.rotation.set(1.3 - tear * 0.7, 0, -0.1);
  }

  /** Paws the ground with one foot. */
  #scrape(age: number): void {
    const { left, right } = this.#arms;
    this.#torso.rotation.set(-0.8, 0, 0);
    this.#head.rotation.set(0.45 + 0.1 * Math.sin(age * 20), 0, 0);
    left.rotation.set(-0.3, 0, -0.5);
    right.rotation.set(-0.3, 0, 0.5);
    const [, leg] = this.#legs;
    if (leg !== undefined) {
      const kick = (age * 2.6) % 1;
      leg.hip.rotation.x = 0.7 - kick * 1.3;
      leg.knee.rotation.x = -0.9 + kick * 0.6;
    }
  }

  /** Bends the knees. 1 is as low as it gets. */
  #fold(depth: number): void {
    for (const { hip, knee } of this.#legs) {
      hip.rotation.x = 1.5 * depth;
      knee.rotation.x = -2.2 * depth;
    }
    const { cos } = Math;
    this.#hips.position.y = THIGH_LENGTH * cos(1.5 * depth) + SHIN_LENGTH * cos(0.7 * depth);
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

/** How far a gun is thrown back that is fired at a certain time: from 1 to 0. */
function recoilAt(age: number): number {
  const since = age - FIRED_SECONDS;
  return since < 0 ? 0 : Math.max(0, 1 - since * 1.6);
}

function joint(parent: Object3D, x = 0, y = 0, z = 0): Object3D {
  const object = new Object3D();
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}
