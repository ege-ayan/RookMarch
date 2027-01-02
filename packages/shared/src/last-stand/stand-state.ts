import type { Position } from "../movement/collision.ts";
import type { Fate } from "../night/night-state.ts";
import type { Bearing } from "./bearing.ts";
import type { StandChoice } from "./choices.ts";
import type { Condition } from "./conditions.ts";
import type { StandDevice } from "./devices.ts";
import type { Finds } from "./finds.ts";
import type { RushKind } from "./pushes.ts";

export const StandPhase = {
  /** At a position, before the dead come for it. */
  preparation: 0,
  /** The dead come for the position without a break. */
  push: 1,
  /** The position has held, and people decide where to go from there. */
  crossroads: 2,
  /** The position is given up, and everybody is on their way to the next one. */
  march: 3,
  /** The position has been overrun, or nobody stands any more. */
  lost: 4,
  /** The sun rises, as people have wanted to wait for it. */
  dawn: 5,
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
  /** The number of the choice that they want, null while they have not said so. */
  vote: number | null;
  /** What they have found, and what they can choose from now, which is nothing most of the time. */
  finds: Finds;
  offer: Finds;
};

/** A box of supplies that comes down from the sky, or lies there. `landsAt` is a tick. */
export type StandDrop = { place: Position; landsAt: number };

export type StandState = {
  phase: StandPhase;
  /** The number of the position that is held, or where everybody is going, among those of the map. */
  position: number;
  /** What is different there. */
  condition: Condition;
  /** The push that goes on, or that comes next, or that was the last one, from 1 on. */
  push: number;
  /** How many have been held. */
  held: number;
  /** The tick at which the phase ends. */
  endsAt: number;
  /** What can be chosen from at the crossroads, and nothing at any other time. */
  choices: readonly StandChoice[];
  /**
   * From where the rush comes that goes on, or else the next one. On the march, from where they give chase. None
   * while nobody knows.
   */
  bearings: readonly Bearing[];
  /** The rush that goes on, or the first one of the push that comes next. */
  rush: RushKind;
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
