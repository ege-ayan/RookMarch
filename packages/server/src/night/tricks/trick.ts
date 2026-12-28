import type { Position } from "@rookmarch/shared/movement/collision";
import type { PuddleKind } from "@rookmarch/shared/night/puddles";
import type { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";

import type { Prey } from "../horde.ts";
import type { Zombie } from "../zombie.ts";
import type { DeadGun } from "./moves.ts";

/** What one of the dead has done that the rest of the night has to know of. */
export const DeedKind = {
  summon: 0,
  burst: 1,
  breach: 2,
  shell: 3,
  maul: 4,
  quake: 5,
  mend: 6,
  spill: 7,
  drum: 8,
} as const;
export type DeedKind = (typeof DeedKind)[keyof typeof DeedKind];

export type Deed = { zombie: Zombie } & (
  | {
      kind: typeof DeedKind.summon;
      /** How many come right beside people. Null for as many as a siren calls, from wherever they are. */
      count: number | null;
      /** Of which kind, null for ordinary ones. */
      of: ZombieKind | null;
    }
  | { kind: typeof DeedKind.burst }
  /** Breaks through whatever is there. */
  | { kind: typeof DeedKind.breach; place: Position }
  /** Fires so many at once at a place. They stray by up to so many metres. */
  | { kind: typeof DeedKind.shell; weapon: DeadGun; target: Position; count: number; strays: number }
  /** Hurts somebody and throws them off their feet, in metres per second. */
  | { kind: typeof DeedKind.maul; preyId: number; damage: number; push: Position | null }
  /** The ground shakes around it. */
  | { kind: typeof DeedKind.quake; metres: number; damage: number; push: number }
  /** Gives back a share of the health of all others that are near. */
  | { kind: typeof DeedKind.mend; metres: number; share: number }
  /** Something lies on the ground there after so many ticks. */
  | { kind: typeof DeedKind.spill; puddle: PuddleKind; place: Position; inTicks: number }
  /** Makes all others faster that are near. */
  | { kind: typeof DeedKind.drum; metres: number; ticks: number }
);

/** What one of the dead sees around it, and how it moves. */
export type Surroundings = {
  prey: readonly Prey[];
  /** To the side, and straight. */
  nearest: { prey: Prey; metres: number } | null;
  /** Whether nothing but air is between its eyes and a person. */
  sees: (prey: Prey) => boolean;
  isSolidAt: (place: Position) => boolean;
  /** The height of the ground under a place, null outside of where the dead can walk. */
  groundUnder: (place: Position) => number | null;
  /** Whether it could fly straight from its feet to a place. */
  isClear: (from: Position, to: Position) => boolean;
  /** Somewhere to stand about so many metres from a place, null if nothing was found. */
  beside: (place: Position, metres: number) => Position | null;
  face: (goal: Position) => void;
  /** Moves it as far as the ground lets it. */
  shift: (byX: number, byZ: number) => void;
  settle: () => void;
};

/** `isBusy` is false for one that goes on like all others. */
export type Turn = { deeds: readonly Deed[]; isBusy: boolean };

export const AS_USUAL: Turn = { deeds: [], isBusy: false };
export const BUSY: Turn = { deeds: [], isBusy: true };
