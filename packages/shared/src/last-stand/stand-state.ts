import type { Position } from "../movement/collision.ts";
import type { Fate } from "../night/night-state.ts";
import type { Bearing } from "./bearing.ts";
import type { StandDevice } from "./devices.ts";

export const StandPhase = {
  /** At a position, before the dead come for it. */
  preparation: 0,
  /** The dead come for the position without a break. */
  push: 1,
  /** The position is given up, and everybody is on their way to the next one. */
  march: 2,
  /** The position has been overrun, or nobody stands any more. */
  lost: 3,
  dawn: 4,
} as const;
export type StandPhase = (typeof StandPhase)[keyof typeof StandPhase];
export const STAND_PHASES: readonly StandPhase[] = Object.values(StandPhase);

/** What everyone is told about one of the people who hold out. */
export type Defender = {
  playerId: number;
  fate: Fate;
  /** The tick at which someone who is down dies. */
  until: number;
  /** How far they have been helped up, from 0 to 1. */
  revival: number;
  /** Down, but able to get up by a kill. */
  hasHope: boolean;
};

/** A box of supplies that comes down from the sky, or lies there. `landsAt` is a tick. */
export type StandDrop = { place: Position; landsAt: number };

export type StandState = {
  phase: StandPhase;
  /** The number of the position that is held, or where everybody is going, from 0 on. */
  leg: number;
  /** The push that goes on, or that comes next. */
  push: number;
  /** The tick at which the phase ends. */
  endsAt: number;
  /** The tick at which the sun rises. */
  dawnAt: number;
  /** From where the rush comes that goes on, or else the next one. On the march, from where they give chase. */
  bearings: readonly Bearing[];
  /** How many rushes there have been in this push, and the tick at which the next one begins, or 0. */
  rushes: number;
  rushAt: number;
  /** Null while there is none to fetch. */
  drop: StandDrop | null;
  /** What everybody together has to build with, and where more of it lies. */
  parts: number;
  caches: readonly Position[];
  devices: readonly StandDevice[];
  /** How far the position is overrun, from 0 to 1. */
  overrun: number;
  defenders: readonly Defender[];
};
