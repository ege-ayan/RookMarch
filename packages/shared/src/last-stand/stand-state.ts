import type { Position } from "../movement/collision.ts";
import type { Fate } from "../night/night-state.ts";
import type { Bearing } from "./bearing.ts";

export const StandPhase = {
  /** Before the first push. */
  preparation: 0,
  /** The dead come without a break. */
  push: 1,
  /** No more of them get up until the next push. */
  breather: 2,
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

/** A box of supplies that comes down from the sky, or lies there. */
export type StandDrop = { place: Position /** A tick. */; landsAt: number };

export type StandState = {
  phase: StandPhase;
  /** The push that goes on, that was last, or that comes first. */
  push: number;
  /** The tick at which the phase ends. */
  endsAt: number;
  /** The tick at which the sun rises. */
  dawnAt: number;
  /** From where the rush comes that goes on, or else the next one. */
  bearings: readonly Bearing[];
  /** How many rushes there have been in this push, and the tick at which the next one begins, or 0. */
  rushes: number;
  rushAt: number;
  /** Null while there is none to fetch. */
  drop: StandDrop | null;
  /** How far the position is overrun, from 0 to 1. */
  overrun: number;
  defenders: readonly Defender[];
};
