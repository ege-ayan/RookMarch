import { ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { MathUtils, type Matrix4, Object3D } from "three";

import { SHIN_LENGTH, SHOULDER, UPPER_ARM_LENGTH } from "../soldiers/soldier-model.ts";
import type { Body, Stance } from "../zombies/shown-zombie.ts";
import { swipeHeight } from "../zombies/zombie-acts.ts";
import { ZombieJoints } from "../zombies/zombie-joints.ts";
import { ZombieRig } from "../zombies/zombie-rig.ts";
import { FallenPart } from "./fallen-model.ts";

/** Whoever poses one is told where each part is. The matrices are only lent. */
export type Placing = (part: FallenPart, at: Matrix4) => void;

/** How far the elbows of somebody are bent who walks, in radians. */
const ELBOWS = { walking: 0.3, running: 1, ox: 0.55, lying: 0.25 } as const;
/** An ox is as broad as a door. */
const OX_BREADTH = 1.3;
/** So far an ankle can bend. */
const ANKLE = { up: 0.5, down: -0.7 } as const;

const ON_THE_NECK = [FallenPart.head, FallenPart.eyes, FallenPart.hair, FallenPart.helmet] as const;

/** The joints that soldiers have as well: elbows and ankles. */
class FallenJoints extends ZombieJoints {
  readonly leftElbow = jointUnder(this.left, -UPPER_ARM_LENGTH);
  readonly rightElbow = jointUnder(this.right, -UPPER_ARM_LENGTH);
  readonly ankles: readonly Object3D[] = this.legs.map(({ knee }) => jointUnder(knee, -SHIN_LENGTH));

  constructor() {
    super();
    this.left.position.set(-SHOULDER.across, SHOULDER.up, 0);
    this.right.position.set(SHOULDER.across, SHOULDER.up, 0);
  }
}

/** Poses each of the fallen in turn, so one rig is enough for all. */
export class FallenRig {
  readonly #joints = new FallenJoints();
  readonly #rig = new ZombieRig(this.#joints);

  pose(stance: Stance, body: Body, place: Placing): void {
    this.#rig.stand(stance, body);
    this.#bend(stance);
    const breadth = stance.kind === ZombieKind.ox ? OX_BREADTH : 1;
    const { root, torso, head } = this.#joints;
    torso.scale.set(breadth, 1, breadth);
    head.scale.set(1 / breadth, 1, 1 / breadth);
    root.updateMatrixWorld();
    this.#place(body, place);
  }

  /** Whoever howls into a radio listens whether somebody answers. */
  #call(age: number): void {
    const { left, right, torso, head, leftElbow, rightElbow } = this.#joints;
    const trembling = Math.sin(age * 31) * 0.05;
    left.rotation.set(2.1 + trembling, 0, 0.18);
    right.rotation.set(2.1 - trembling, 0, -0.18);
    leftElbow.rotation.x = 2.1;
    rightElbow.rotation.x = 2.1;
    torso.rotation.set(0.22 + trembling, 0.1 * Math.sin(age * 5), 0);
    head.rotation.set(0.5 + trembling, 0, 0.12 * Math.sin(age * 7));
  }

  #bend(stance: Stance): void {
    const { leftElbow, rightElbow, ankles, legs } = this.#joints;
    const [left, right] = elbowsOf(stance);
    leftElbow.rotation.x = left;
    rightElbow.rotation.x = right;
    for (const [index, { hip, knee }] of legs.entries()) {
      const ankle = ankles[index];
      if (ankle !== undefined) {
        const level = -(hip.rotation.x + knee.rotation.x) * 0.8;
        ankle.rotation.x = stance.fall === 0 ? MathUtils.clamp(level, ANKLE.down, ANKLE.up) : ANKLE.down / 2;
      }
    }
    if (stance.kind === ZombieKind.howler && stance.action === ZombieAction.howl && stance.fall === 0) {
      this.#call(stance.age);
    }
  }

  #place(body: Body, place: Placing): void {
    const { torso, hips, head, left, right, leftElbow, rightElbow, legs, ankles } = this.#joints;
    place(FallenPart.torso, torso.matrixWorld);
    place(FallenPart.lamp, torso.matrixWorld);
    place(FallenPart.hips, hips.matrixWorld);
    if (body.hasHead) {
      for (const part of ON_THE_NECK) {
        place(part, head.matrixWorld);
      }
    }
    if (body.hasLeftArm) {
      place(FallenPart.upperLeft, left.matrixWorld);
      place(FallenPart.foreLeft, leftElbow.matrixWorld);
    }
    if (body.hasRightArm) {
      place(FallenPart.upperRight, right.matrixWorld);
      place(FallenPart.foreRight, rightElbow.matrixWorld);
    }
    for (const [index, { side, hip, knee }] of legs.entries()) {
      if (body.hasLegs) {
        place(side < 0 ? FallenPart.thighLeft : FallenPart.thighRight, hip.matrixWorld);
        place(FallenPart.shin, knee.matrixWorld);
        place(FallenPart.foot, (ankles[index] ?? knee).matrixWorld);
      } else {
        place(FallenPart.stump, hip.matrixWorld);
      }
    }
  }
}

function elbowsOf({ kind, action, age, stride, effort, luck, fall }: Stance): readonly [left: number, right: number] {
  if (fall !== 0) {
    return [ELBOWS.lying + luck * 0.5, ELBOWS.lying + (1 - luck) * 0.5];
  }
  if (action === ZombieAction.swipe) {
    const bent = 0.15 + swipeHeight(age) * 0.8;
    return [bent, bent];
  }
  if (action === ZombieAction.climb) {
    const reach = Math.sin(age * 7) * 0.5;
    return [0.6 - reach, 0.6 + reach];
  }
  if (kind === ZombieKind.runner) {
    const pump = Math.sin(stride) * 0.35 * effort;
    return [ELBOWS.running + pump, ELBOWS.running - pump];
  }
  if (kind === ZombieKind.ox) {
    return [ELBOWS.ox, ELBOWS.ox];
  }
  return [ELBOWS.walking + luck * 0.6, ELBOWS.walking + (1 - luck) * 0.6];
}

function jointUnder(parent: Object3D, y: number): Object3D {
  const object = new Object3D();
  object.position.y = y;
  parent.add(object);
  return object;
}
