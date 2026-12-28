import { MathUtils } from "three";

import type { Spot } from "../weapons/track.ts";

/** How somebody who has died lies on the ground. Places are in voxels, from their waist upwards. */
type Fall = {
  /** Radians that they tip over: backwards, and to their left. */
  back: number;
  left: number;
  /** How far the middle of their body is above the ground, in voxels. */
  thick: number;
  leftHand: Spot;
  rightHand: Spot;
  weapon: { at: Spot; turn: Spot };
  /** How far the head drops, in radians. */
  head: number;
};

const FALLS: readonly Fall[] = [
  {
    back: Math.PI / 2,
    left: 0,
    thick: 2.9,
    leftHand: [-7.6, 5, 2],
    rightHand: [6.2, 13.5, 1.6],
    weapon: { at: [8.4, 1, 1.6], turn: [1.5, 0.35, 1.5] },
    head: 0.1,
  },
  {
    back: -Math.PI / 2,
    left: 0,
    thick: 2.5,
    leftHand: [-5.4, 13.6, -1.6],
    rightHand: [7.4, 6.4, -1.8],
    weapon: { at: [7.6, 5, -1.8], turn: [1.6, -0.4, 1.5] },
    head: -0.2,
  },
  {
    back: 0.25,
    left: Math.PI / 2,
    thick: 3.6,
    leftHand: [-3.4, 9, -6.4],
    rightHand: [-1.6, 5, -6],
    weapon: { at: [-3.4, 6, -8.6], turn: [1.5, 0.2, 0.1] },
    head: -0.3,
  },
];

/** The way down begins slowly, and ends on the ground with a little jolt. */
export function tippedAt(fall: number): number {
  const landed = 0.82;
  return fall < landed ? (fall / landed) ** 2.2 : 1 - Math.sin(((fall - landed) / (1 - landed)) * Math.PI) * 0.045;
}

export function fallOf(luck: number): Fall & { turned: number } {
  const index = Math.floor(luck * FALLS.length) % FALLS.length;
  const [first] = FALLS;
  const fall = FALLS[index] ?? first;
  if (fall === undefined) {
    throw new Error("There is no way to fall.");
  }
  return { ...fall, turned: MathUtils.lerp(-0.7, 0.7, (luck * 17) % 1) };
}
