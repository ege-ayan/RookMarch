import type { HitBox } from "../combat/boxes.ts";
import type { Position } from "../movement/collision.ts";
import { TICKS_PER_SECOND } from "../rules.ts";
import { type Airborne, seenFrom } from "./airframe.ts";
import type { PlaneState } from "./plane.ts";
import type { PlaneType } from "./plane-kinds.ts";
import { planeTraits } from "./plane-traits.ts";

/** Where an aircraft can be hit. */
export const PlanePart = { body: 0, leftWing: 1, rightWing: 2, engine: 3, tail: 4 } as const;
export type PlanePart = (typeof PlanePart)[keyof typeof PlanePart];

/** The parts that can break. Nobody mends them in the air. */
export type PlaneFault = Exclude<PlanePart, typeof PlanePart.body>;
export const PLANE_FAULTS: readonly PlaneFault[] = [
  /** It leans and turns that way, and cannot hold its height any more. */
  PlanePart.leftWing,
  PlanePart.rightWing,
  /** Loses its oil, and with that its power bit by bit. */
  PlanePart.engine,
  /** Hardly turns. */
  PlanePart.tail,
];

/** What is broken. */
export type PlaneFaults = Readonly<Record<PlaneFault, boolean>>;
export const ALL_SOUND: PlaneFaults = {
  [PlanePart.leftWing]: false,
  [PlanePart.rightWing]: false,
  [PlanePart.engine]: false,
  [PlanePart.tail]: false,
};

/** A part breaks after this much of the health of its aircraft in damage. */
export const BREAKING_SHARE: Readonly<Record<PlaneFault, number>> = {
  [PlanePart.leftWing]: 0.35,
  [PlanePart.rightWing]: 0.35,
  [PlanePart.engine]: 0.25,
  [PlanePart.tail]: 0.3,
};

/** An engine that has been hit runs for so long until it has lost all of its oil. */
export const OIL_TICKS = TICKS_PER_SECOND * 20;

/** Metres from the middle of an aircraft with two engines to each of them. */
const ENGINE_ASIDE = 2.2;

const TAIL: readonly HitBox[] = [
  { from: [-0.8, -0.9, 2.6], to: [0.8, 1.1, 5] },
  { from: [-2.2, -0.2, 3.4], to: [2.2, 1.9, 5] },
];
const LEFT_WING: HitBox = { from: [-5.8, -0.6, -1.7], to: [-0.8, 0.4, 1.3] };
const RIGHT_WING: HitBox = { from: [0.8, -0.6, -1.7], to: [5.8, 0.4, 1.3] };

/** Together these fill the boxes of an airframe. Where two of them meet, the first one counts. */
const WITH_ONE_ENGINE: readonly (readonly [PlanePart, readonly HitBox[]])[] = [
  [PlanePart.engine, [{ from: [-0.8, -0.9, -4.8], to: [0.8, 1.1, -1.8] }]],
  [PlanePart.body, [{ from: [-0.8, -0.9, -1.8], to: [0.8, 1.1, 2.6] }]],
  [PlanePart.tail, TAIL],
  [PlanePart.leftWing, [LEFT_WING]],
  [PlanePart.rightWing, [RIGHT_WING]],
];
const WITH_TWO_ENGINES: typeof WITH_ONE_ENGINE = [
  [
    PlanePart.engine,
    [-ENGINE_ASIDE, ENGINE_ASIDE].map((x) => ({ from: [x - 0.5, -0.7, -4.6], to: [x + 0.5, 0.5, -0.9] })),
  ],
  [PlanePart.body, [{ from: [-0.8, -0.9, -4.8], to: [0.8, 1.1, 2.6] }]],
  [PlanePart.tail, TAIL],
  [PlanePart.leftWing, [LEFT_WING]],
  [PlanePart.rightWing, [RIGHT_WING]],
];

/** The part of an aircraft that is closest to a place, such as the one where a shell bursts beside it. */
export function partAt(plane: Airborne & PlaneType, place: Position): PlanePart {
  const spot = seenFrom(plane, place);
  const parts = planeTraits(plane).engines === 1 ? WITH_ONE_ENGINE : WITH_TWO_ENGINES;
  let [closest, least]: [PlanePart, number] = [PlanePart.body, Number.POSITIVE_INFINITY];
  for (const [part, boxes] of parts) {
    const metres = Math.min(...boxes.map((box) => metresTo(box, spot)));
    if (metres < least) {
      [closest, least] = [part, metres];
    }
  }
  return closest;
}

/** What is left of the power of the engines, from 0 to 1. Without any, an aircraft can only glide. */
export function powerShare(plane: PlaneType & Pick<PlaneState, "fuel" | "oil" | "isLost">): number {
  if (plane.fuel === 0 || plane.isLost) {
    return 0;
  }
  // Only one engine has been hit, and the others go on.
  const { engines } = planeTraits(plane);
  return (engines - 1 + plane.oil / OIL_TICKS) / engines;
}

/** 1 if its left wing is broken, -1 if the right one is, and 0 if it flies straight. */
export function pullOf({ faults }: Pick<PlaneState, "faults">): number {
  return Number(faults[PlanePart.leftWing]) - Number(faults[PlanePart.rightWing]);
}

/** Whether an aircraft cannot stay in the air for long, whatever its pilot does. */
export function isGoingDown(plane: PlaneState): boolean {
  return powerShare(plane) === 0 || pullOf(plane) !== 0;
}

function metresTo({ from, to }: HitBox, spot: Position): number {
  const away = ([0, 1, 2] as const).map((axis) => Math.max(from[axis] - spot[axis], 0, spot[axis] - to[axis]));
  return Math.hypot(...away);
}
