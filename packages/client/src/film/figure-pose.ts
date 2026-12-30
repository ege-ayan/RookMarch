import type { Position } from "@rookmarch/shared/movement/collision";

/**
 * How somebody holds themselves, in metres from the floor under them while they look to -z, and in radians.
 * Hands and feet go where they are told, as far as arms and legs reach.
 */
export type Pose = {
  hips: Position;
  /** The upper body: forward, round to the left, and over to the left. */
  lean: number;
  twist: number;
  sway: number;
  /** The head, next to the upper body: down, round to the left, and over to the left. */
  nod: number;
  turn: number;
  tilt: number;
  left: Position;
  right: Position;
  leftFoot: Position;
  rightFoot: Position;
};

export const STANDING: Pose = {
  hips: [0, 0.79, 0],
  ...{ lean: 0.03, twist: 0, sway: 0, nod: 0, turn: 0, tilt: 0 },
  ...{ left: [-0.3, 0.8, -0.05], right: [0.3, 0.8, -0.05] },
  ...{ leftFoot: [-0.12, 0, -0.03], rightFoot: [0.12, 0, 0.03] },
};

/** On a chair with a cushion, at a table that was made for taller people. */
export const SITTING: Pose = {
  hips: [0, 0.76, 0.1],
  ...{ lean: 0.12, twist: 0, sway: 0, nod: 0.05, turn: 0, tilt: 0 },
  ...{ left: [-0.24, 1.05, -0.5], right: [0.24, 1.05, -0.5] },
  ...{ leftFoot: [-0.16, 0.12, -0.42], rightFoot: [0.16, 0.12, -0.42] },
};

/** So much of the way from one to the other. */
export function between(from: Pose, to: Pose, share: number): Pose {
  const number = (one: number, other: number): number => one + (other - one) * share;
  const place = (one: Position, other: Position): Position => [
    number(one[0], other[0]),
    number(one[1], other[1]),
    number(one[2], other[2]),
  ];
  return {
    hips: place(from.hips, to.hips),
    lean: number(from.lean, to.lean),
    twist: number(from.twist, to.twist),
    sway: number(from.sway, to.sway),
    nod: number(from.nod, to.nod),
    turn: number(from.turn, to.turn),
    tilt: number(from.tilt, to.tilt),
    left: place(from.left, to.left),
    right: place(from.right, to.right),
    leftFoot: place(from.leftFoot, to.leftFoot),
    rightFoot: place(from.rightFoot, to.rightFoot),
  };
}

/** How far somebody swings their arms and legs who runs for their life, in metres. */
const STRIDE = { foot: 0.42, lift: 0.26, hand: 0.34, bounce: 0.06 } as const;

/** Somebody who runs. `phase` goes on by two pi with every second step. */
export function running(phase: number, isInPanic: boolean): Pose {
  const [ahead, up] = [Math.sin(phase), Math.cos(phase)];
  const foot = (side: number, way: number, lift: number): Position => [
    side * 0.11,
    Math.max(0, lift) * STRIDE.lift,
    -way * STRIDE.foot,
  ];
  // Whoever panics runs with both hands above their head.
  const hand = (side: number, way: number): Position =>
    isInPanic
      ? [side * (0.34 + way * 0.08), 1.86 + way * 0.1, -0.1]
      : [side * 0.3, 1.08 + way * 0.1, -0.12 - way * STRIDE.hand];
  return {
    hips: [0, 0.76 + Math.abs(up) * STRIDE.bounce, 0],
    ...{ lean: isInPanic ? 0.08 : 0.3, twist: ahead * 0.18, sway: up * 0.06, nod: -0.05, turn: 0, tilt: up * 0.08 },
    ...{ left: hand(-1, -ahead), right: hand(1, ahead) },
    ...{ leftFoot: foot(-1, ahead, up), rightFoot: foot(1, -ahead, -up) },
  };
}
