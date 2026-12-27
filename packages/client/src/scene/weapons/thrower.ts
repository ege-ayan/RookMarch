import { THROW_TICKS } from "@rookmarch/shared/combat/soldier";

import { type Spot, spotAt, type Track } from "./track.ts";

/** Where the left hand is during a throw, in metres from the eyes: it lifts something, holds it ready, and lets go. */
const LIFT: Track = [
  [0, [-0.3, -0.52, -0.36]],
  [0.35, [-0.26, -0.3, -0.42]],
  [1, [-0.31, -0.05, -0.5]],
];
const LET_GO: Track = [
  [0, [-0.31, -0.05, -0.5]],
  [0.16, [-0.33, 0.06, -0.34]],
  [0.42, [-0.1, -0.02, -0.82]],
  [0.62, [-0.02, -0.26, -0.7]],
  [1, [-0.2, -0.56, -0.4]],
];
const LIFTED: Track = [
  [0, [0, 0, 0.2]],
  [1, [0.35, 0, 0.1]],
];
const THROWN: Track = [
  [0, [0.35, 0, 0.1]],
  [0.16, [0.9, 0, 0.1]],
  [0.42, [-0.7, 0, -0.2]],
  [1, [-1, 0, 0]],
];

/** The hand of whoever throws, and whether what they throw is still in it. */
export type ThrowingHand = { at: Spot; turn: Spot; isFull: boolean };

/** Null when nobody throws. */
export function throwingHand(ticksLeft: number): ThrowingHand | null {
  const { all, released } = THROW_TICKS;
  if (ticksLeft === 0) {
    return null;
  }
  if (ticksLeft >= released) {
    const share = (all - ticksLeft) / (all - released);
    return { at: spotAt(LIFT, share), turn: spotAt(LIFTED, share), isFull: true };
  }
  const share = 1 - ticksLeft / released;
  return { at: spotAt(LET_GO, share), turn: spotAt(THROWN, share), isFull: share < 0.3 };
}
