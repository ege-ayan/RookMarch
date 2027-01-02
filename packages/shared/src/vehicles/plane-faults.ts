import { TICKS_PER_SECOND } from "../rules.ts";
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

/** The same aircraft with that broken as well. Without both of its wings nothing flies. */
export function broken(plane: PlaneState, part: PlaneFault): PlaneState {
  const faults = { ...plane.faults, [part]: true };
  return { ...plane, faults, isLost: plane.isLost || (faults[PlanePart.leftWing] && faults[PlanePart.rightWing]) };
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

/** A broken wing ends so far from the middle of its aircraft, in metres. */
export const STUB_METRES = 2.6;

/** Whether what lies so far to the right of the middle of an aircraft is still on it. */
export function isStillOn({ faults }: Pick<PlaneState, "faults">, x: number): boolean {
  return Math.abs(x) <= STUB_METRES || !faults[x < 0 ? PlanePart.leftWing : PlanePart.rightWing];
}

/** Whether an aircraft cannot stay in the air for long, whatever its pilot does. */
export function isGoingDown(plane: PlaneState): boolean {
  return powerShare(plane) === 0 || pullOf(plane) !== 0;
}
