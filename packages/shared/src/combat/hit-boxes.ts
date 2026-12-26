import type { Position } from "../movement/collision.ts";

export const BodyPart = { head: 0, chest: 1, stomach: 2, limb: 3 } as const;
export type BodyPart = (typeof BodyPart)[keyof typeof BodyPart];

/** What a hit there does, as a share of the weapon's damage. */
export const DAMAGE_SHARE: Readonly<Record<BodyPart, number>> = {
  [BodyPart.head]: 2,
  [BodyPart.chest]: 1,
  [BodyPart.stomach]: 0.9,
  [BodyPart.limb]: 0.75,
};

/** Someone who can be hit. */
export type Target = { feet: Position; yaw: number; isCrouched: boolean };

/** `share` is how much of the line lies before the hit, from 0 to 1. */
export type BodyHit = { part: BodyPart; share: number };

/** Metres from the feet of someone who looks along -z. */
type HitBox = { part: BodyPart; from: Position; to: Position };

const STANDING_BOXES: readonly HitBox[] = [
  { part: BodyPart.head, from: [-0.16, 1.42, -0.18], to: [0.16, 1.82, 0.16] },
  { part: BodyPart.chest, from: [-0.2, 1.08, -0.15], to: [0.2, 1.42, 0.24] },
  { part: BodyPart.stomach, from: [-0.2, 0.78, -0.15], to: [0.2, 1.08, 0.15] },
  { part: BodyPart.limb, from: [-0.32, 0.8, -0.4], to: [-0.2, 1.4, 0.12] },
  { part: BodyPart.limb, from: [0.2, 0.8, -0.4], to: [0.32, 1.4, 0.12] },
  { part: BodyPart.limb, from: [-0.2, 0, -0.18], to: [0.2, 0.78, 0.15] },
];

const CROUCHED_BOXES: readonly HitBox[] = [
  { part: BodyPart.head, from: [-0.16, 0.84, -0.42], to: [0.16, 1.26, -0.06] },
  { part: BodyPart.chest, from: [-0.2, 0.55, -0.36], to: [0.2, 0.86, 0.14] },
  { part: BodyPart.stomach, from: [-0.2, 0.28, -0.24], to: [0.2, 0.55, 0.16] },
  { part: BodyPart.limb, from: [-0.32, 0.4, -0.6], to: [-0.2, 0.85, 0] },
  { part: BodyPart.limb, from: [0.2, 0.4, -0.6], to: [0.32, 0.85, 0] },
  { part: BodyPart.limb, from: [-0.2, 0, -0.5], to: [0.2, 0.4, 0.2] },
];

/** The first part of a body on the straight line between two places, or null. */
export function firstBodyPart(target: Target, from: Position, to: Position): BodyHit | null {
  const start = seenFrom(target, from);
  const end = seenFrom(target, to);
  let first: BodyHit | null = null;
  for (const { part, ...box } of target.isCrouched ? CROUCHED_BOXES : STANDING_BOXES) {
    const share = entry(box, start, end);
    if (share !== null && (first === null || share < first.share)) {
      first = { part, share };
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

/** The share of the line before it enters the box, or null when it misses. */
function entry(box: Pick<HitBox, "from" | "to">, start: Position, end: Position): number | null {
  let [enters, leaves] = [0, 1];
  for (const axis of [0, 1, 2] as const) {
    const way = end[axis] - start[axis];
    // Along a side the shares are infinite, or not a number exactly on it, which misses.
    const one = (box.from[axis] - start[axis]) / way;
    const other = (box.to[axis] - start[axis]) / way;
    enters = Math.max(enters, Math.min(one, other));
    leaves = Math.min(leaves, Math.max(one, other));
  }
  return enters <= leaves ? enters : null;
}
