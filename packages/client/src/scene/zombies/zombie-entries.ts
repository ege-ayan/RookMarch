import { BreachKind } from "@rookmarch/shared/maps/game-map";
import { MathUtils } from "three";

import type { ZombieJoints } from "./zombie-joints.ts";

/** How long it takes one of the dead to come in, in seconds. */
const SECONDS = 1;
/** How high the ceiling is that they fall through, and when they hit the floor. */
const DROP = { metres: 3.4, share: 0.42 } as const;
const GRAVE_METRES = 1.8;

/** Where one is on its way in, next to where it will stand: metres ahead and up, and how far it lies on its back. */
export type Entry = { ahead: number; up: number; fall: number };

/** Poses one that comes in. `age` is for how long it has done so. */
export function enter(joints: ZombieJoints, breach: BreachKind, age: number): Entry {
  const share = Math.min(1, age / SECONDS);
  switch (breach) {
    case BreachKind.window:
      return overTheSill(joints, share);
    case BreachKind.ground:
      return outOfTheGround(joints, share, age);
    case BreachKind.ceiling:
      return throughTheCeiling(joints, share);
    case BreachKind.chimney:
      return outOfTheFire(joints, share, age);
    case BreachKind.lift:
      return outOfTheLift(joints, share);
    case BreachKind.drawer:
      return outOfTheDrawer(joints, share);
  }
}

/** Two hands first, then a head, and then all of it crouches between the panes. */
function overTheSill(joints: ZombieJoints, share: number): Entry {
  const { left, right, torso, head, jaw } = joints;
  const pulled = MathUtils.smoothstep(share, 0.2, 0.75);
  joints.fold(0.75 * pulled);
  left.rotation.set(2.6 - 1.7 * pulled, 0, -0.35);
  right.rotation.set(2.8 - 1.9 * pulled, 0, 0.35);
  torso.rotation.set(-0.3 - 0.75 * pulled, 0.25 * Math.sin(share * 9), 0);
  head.rotation.set(0.2 + 0.7 * pulled, 0, 0.4 * Math.sin(share * 11));
  jaw.rotation.x = -0.9;
  return { ahead: -0.55 * (1 - pulled), up: -1.35 * (1 - pulled), fall: 0 };
}

function outOfTheGround({ left, right, jaw }: ZombieJoints, share: number, age: number): Entry {
  const claw = Math.sin(age * 11);
  left.rotation.set(2.6 + claw * 0.3, 0, -0.2);
  right.rotation.set(2.7 - claw * 0.3, 0, 0.2);
  jaw.rotation.x = -0.6;
  return { ahead: 0, up: -GRAVE_METRES * (1 - MathUtils.smoothstep(share, 0, 1)), fall: 0 };
}

/** Lands on all fours, and looks up. */
function throughTheCeiling(joints: ZombieJoints, share: number): Entry {
  const { left, right, torso, head, jaw } = joints;
  if (share < DROP.share) {
    const flail = Math.sin(share * 40);
    left.rotation.set(2.2 + flail * 0.5, 0, -0.9);
    right.rotation.set(2.2 - flail * 0.5, 0, 0.9);
    jaw.rotation.x = -1;
    return { ahead: 0, up: DROP.metres * (1 - (share / DROP.share) ** 2), fall: 0 };
  }
  const up = MathUtils.smoothstep(share, 0.62, 1);
  joints.fold(1 - up);
  torso.rotation.set(-1.25 * (1 - up) - 0.2, 0, 0);
  head.rotation.set(1.1 * MathUtils.smoothstep(share, 0.5, 0.68) * (1 - up), 0, 0.5 * (1 - up));
  left.rotation.set(1.3, 0, -0.5 * (1 - up));
  right.rotation.set(1.3, 0, 0.5 * (1 - up));
  return { ahead: 0, up: 0, fall: 0 };
}

function outOfTheFire(joints: ZombieJoints, share: number, age: number): Entry {
  const { left, right, torso, head, jaw } = joints;
  const up = MathUtils.smoothstep(share, 0.65, 1);
  const pull = Math.sin(age * 13);
  joints.fold(1 - up);
  torso.rotation.set(-1.35 * (1 - up) - 0.2, 0, pull * 0.1);
  head.rotation.set(1.1 * (1 - up), 0, 0);
  left.rotation.set(1.7 + pull * 0.6, 0, -0.2);
  right.rotation.set(1.7 - pull * 0.6, 0, 0.2);
  jaw.rotation.x = -0.8;
  return { ahead: -0.8 * (1 - MathUtils.smoothstep(share, 0, 0.8)), up: 0, fall: 0 };
}

/** Stands there as anybody would who has waited for their floor. */
function outOfTheLift(joints: ZombieJoints, share: number): Entry {
  const { left, right, torso, head, jaw } = joints;
  const awake = MathUtils.smoothstep(share, 0.55, 0.8);
  joints.step(0, 0, 1);
  left.rotation.set(1.2 * awake, 0, -0.05);
  right.rotation.set(1.4 * awake, 0, 0.05);
  torso.rotation.set(-0.3 * awake, 0, 0);
  head.rotation.set(-0.5 * (1 - awake), 0, 0.6 * awake);
  jaw.rotation.x = -0.9 * awake;
  return { ahead: -0.5 * (1 - awake), up: 0, fall: 0 };
}

/** Feet first, as it was filed. */
function outOfTheDrawer(joints: ZombieJoints, share: number): Entry {
  const { left, right, torso, head, jaw } = joints;
  const up = MathUtils.smoothstep(share, 0.5, 1);
  joints.step(0, 0, 1);
  left.rotation.set(0.9 * up, 0, 0.15);
  right.rotation.set(0.9 * up, 0, -0.15);
  torso.rotation.set(-0.7 * Math.sin(up * Math.PI), 0, 0);
  head.rotation.set(0, 0, 0);
  jaw.rotation.x = -0.6 * up;
  return { ahead: -0.9 * (1 - MathUtils.smoothstep(share, 0, 0.5)), up: 0.45 * (1 - up), fall: 1 - up };
}
