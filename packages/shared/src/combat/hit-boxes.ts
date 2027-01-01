import type { Position } from "../movement/collision.ts";
import { type Posture, sizeOf } from "../movement/player.ts";
import { entryInto, grown, type HitBox } from "./boxes.ts";

export const BodyPart = {
  head: 0,
  chest: 1,
  stomach: 2,
  arm: 3,
  leg: 4,
  /** Something held or worn in front of the body, which takes the hit. */
  shield: 5,
  /** Where some of the dead can hardly bear a hit. */
  sore: 6,
} as const;
export type BodyPart = (typeof BodyPart)[keyof typeof BodyPart];

/** What a hit there does, as a share of the weapon's damage. */
export const DAMAGE_SHARE: Readonly<Record<BodyPart, number>> = {
  [BodyPart.head]: 2,
  [BodyPart.chest]: 1,
  [BodyPart.stomach]: 0.9,
  [BodyPart.arm]: 0.75,
  [BodyPart.leg]: 0.75,
  [BodyPart.shield]: 1,
  [BodyPart.sore]: 3,
};

/** Someone who can be hit. */
export type Target = {
  feet: Position;
  yaw: number;
  isCrouched: boolean;
  /** Lies flat on the ground, with the legs behind them. False by default. */
  isProne?: boolean;
  /** Has nothing but their head above the water. False by default. */
  isSwimming?: boolean;
  /** How far their head is out to their right, in metres, 0 by default. */
  lean?: number;
  /** How large they are next to a soldier, 1 by default. */
  size?: number;
  /** What there is to hit besides the body of a soldier. */
  extras?: readonly PartBox[];
};

/** Where to aim at someone: at their chest, or at the head of a swimmer. */
export function chestOf({
  feet: [x, y, z],
  isCrouched,
  isProne = false,
  isSwimming = false,
}: Pick<Target, "feet" | "isCrouched" | "isProne" | "isSwimming">): Position {
  const { height, eyes } = sizeOf({ isCrouched, isProne });
  // Somebody who lies has their chest right under their chin.
  return [x, y + (isSwimming ? eyes : height * (isProne ? 0.5 : 0.6)), z];
}

/** `share` is how much of the line lies before the hit, from 0 to 1. */
export type BodyHit = { part: BodyPart; share: number };

/** Metres from the feet of someone who looks along -z. */
export type PartBox = HitBox & { part: BodyPart };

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

/** The head is where it is above the feet of others, and everything else lies behind it. */
const PRONE_BOXES: readonly PartBox[] = [
  { part: BodyPart.head, from: [-0.16, 0.4, -0.2], to: [0.16, 0.76, 0.16] },
  { part: BodyPart.chest, from: [-0.2, 0.08, 0], to: [0.2, 0.4, 0.5] },
  { part: BodyPart.stomach, from: [-0.2, 0.02, 0.5], to: [0.2, 0.32, 0.85] },
  { part: BodyPart.arm, from: [-0.38, 0, -0.4], to: [-0.2, 0.42, 0.2] },
  { part: BodyPart.arm, from: [0.2, 0, -0.4], to: [0.38, 0.42, 0.2] },
  { part: BodyPart.leg, from: [-0.26, 0, 0.85], to: [0.26, 0.26, 1.65] },
];

function boxesOf({ isCrouched, isProne = false }: Posture): readonly PartBox[] {
  if (isProne) {
    return PRONE_BOXES;
  }
  return isCrouched ? CROUCHED_BOXES : STANDING_BOXES;
}

/** How far each part of a body goes along with a head that leans out. */
const LEANING_SHARE: Readonly<Partial<Record<BodyPart, number>>> = {
  [BodyPart.head]: 1,
  [BodyPart.chest]: 0.65,
  [BodyPart.arm]: 0.65,
  [BodyPart.stomach]: 0.3,
};

function leaning({ part, from, to }: PartBox, metres: number): PartBox {
  const aside = metres * (LEANING_SHARE[part] ?? 0);
  return { part, from: [from[0] + aside, from[1], from[2]], to: [to[0] + aside, to[1], to[2]] };
}

/** The first part of a body on the straight line between two places, or within `margin` metres of it, or null. */
export function firstBodyPart(target: Target, from: Position, to: Position, margin = 0): BodyHit | null {
  const { size = 1, extras = [], lean = 0 } = target;
  const boxes = boxesOf(target);
  const [start, end] = [seenFrom(target, from, size), seenFrom(target, to, size)];
  let first: BodyHit | null = null;
  for (const { part, ...box } of [
    ...(lean === 0 ? boxes : boxes.map((straight) => leaning(straight, lean))),
    ...extras,
  ]) {
    const entry = entryInto(margin === 0 ? box : grown(box, margin), start, end);
    if (entry !== null && (first === null || entry.share < first.share)) {
      first = { part, share: entry.share };
    }
  }
  return first;
}

/** How far to the side a blow still lands, in metres. A stock or a spade is no needle. */
const BLOW_MARGIN = 0.4;

/** Where a blow lands that is swung along a line. One that only brushes past counts for the chest. */
export function firstStruckPart(target: Target, from: Position, to: Position): BodyHit | null {
  const straight = firstBodyPart(target, from, to);
  const brushed = straight === null ? firstBodyPart(target, from, to, BLOW_MARGIN) : null;
  return brushed === null ? straight : { ...brushed, part: BodyPart.chest };
}

/** A place as measured from the target's feet, turned and shrunk so that it is a soldier who looks along -z. */
function seenFrom({ feet, yaw }: Target, [x, y, z]: Position, size: number): Position {
  const [awayX, awayZ] = [x - feet[0], z - feet[2]];
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  return [(awayX * cos - awayZ * sin) / size, (y - feet[1]) / size, (awayX * sin + awayZ * cos) / size];
}
