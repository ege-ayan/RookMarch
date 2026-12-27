import type { Position } from "../movement/collision.ts";
import { entryInto, type HitBox } from "./boxes.ts";

export const BodyPart = { head: 0, chest: 1, stomach: 2, arm: 3, leg: 4 } as const;
export type BodyPart = (typeof BodyPart)[keyof typeof BodyPart];

/** What a hit there does, as a share of the weapon's damage. */
export const DAMAGE_SHARE: Readonly<Record<BodyPart, number>> = {
  [BodyPart.head]: 2,
  [BodyPart.chest]: 1,
  [BodyPart.stomach]: 0.9,
  [BodyPart.arm]: 0.75,
  [BodyPart.leg]: 0.75,
};

/** Someone who can be hit. */
export type Target = { feet: Position; yaw: number; isCrouched: boolean };

/** `share` is how much of the line lies before the hit, from 0 to 1. */
export type BodyHit = { part: BodyPart; share: number };

/** Metres from the feet of someone who looks along -z. */
type PartBox = HitBox & { part: BodyPart };

const STANDING_BOXES: readonly PartBox[] = [
  { part: BodyPart.head, from: [-0.16, 1.42, -0.18], to: [0.16, 1.82, 0.16] },
  { part: BodyPart.chest, from: [-0.2, 1.08, -0.15], to: [0.2, 1.42, 0.24] },
  { part: BodyPart.stomach, from: [-0.2, 0.78, -0.15], to: [0.2, 1.08, 0.15] },
  { part: BodyPart.arm, from: [-0.32, 0.8, -0.4], to: [-0.2, 1.4, 0.12] },
  { part: BodyPart.arm, from: [0.2, 0.8, -0.4], to: [0.32, 1.4, 0.12] },
  { part: BodyPart.leg, from: [-0.2, 0, -0.18], to: [0.2, 0.78, 0.15] },
];

const CROUCHED_BOXES: readonly PartBox[] = [
  { part: BodyPart.head, from: [-0.16, 0.84, -0.42], to: [0.16, 1.26, -0.06] },
  { part: BodyPart.chest, from: [-0.2, 0.55, -0.36], to: [0.2, 0.86, 0.14] },
  { part: BodyPart.stomach, from: [-0.2, 0.28, -0.24], to: [0.2, 0.55, 0.16] },
  { part: BodyPart.arm, from: [-0.32, 0.4, -0.6], to: [-0.2, 0.85, 0] },
  { part: BodyPart.arm, from: [0.2, 0.4, -0.6], to: [0.32, 0.85, 0] },
  { part: BodyPart.leg, from: [-0.2, 0, -0.5], to: [0.2, 0.4, 0.2] },
];

/** The first part of a body on the straight line between two places, or null. */
export function firstBodyPart(target: Target, from: Position, to: Position): BodyHit | null {
  const start = seenFrom(target, from);
  const end = seenFrom(target, to);
  let first: BodyHit | null = null;
  for (const { part, ...box } of target.isCrouched ? CROUCHED_BOXES : STANDING_BOXES) {
    const entry = entryInto(box, start, end);
    if (entry !== null && (first === null || entry.share < first.share)) {
      first = { part, share: entry.share };
    }
  }
  return first;
}

/** A place as measured from the target's feet, turned so that the target looks along -z. */
function seenFrom({ feet, yaw }: Target, [x, y, z]: Position): Position {
  const [awayX, awayZ] = [x - feet[0], z - feet[2]];
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  return [awayX * cos - awayZ * sin, y - feet[1], awayX * sin + awayZ * cos];
}
