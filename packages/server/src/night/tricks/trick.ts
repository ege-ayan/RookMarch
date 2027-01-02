import type { Position } from "@rookmarch/shared/movement/collision";

import type { Prey } from "../horde.ts";
import type { Zombie } from "../zombie.ts";

/** What one of the dead has done that others have to know of. */
export const DeedKind = { summon: 0, breach: 1, maul: 2 } as const;
export type DeedKind = (typeof DeedKind)[keyof typeof DeedKind];

export type Deed = { zombie: Zombie } & (
  | { kind: typeof DeedKind.summon }
  /** Breaks through whatever is there. */
  | { kind: typeof DeedKind.breach; place: Position }
  /** Hurts somebody and throws them off their feet, in metres per second. */
  | { kind: typeof DeedKind.maul; preyId: number; damage: number; push: Position }
);

/** What one of the dead sees around it, and how it moves. */
export type Surroundings = {
  prey: readonly Prey[];
  /** To the side, and straight. */
  nearest: { prey: Prey; metres: number } | null;
  /** Whether nothing but air is between its eyes and a person. */
  sees: (prey: Prey) => boolean;
  isSolidAt: (place: Position) => boolean;
  face: (goal: Position) => void;
  /** Moves it as far as the ground lets it. */
  shift: (byX: number, byZ: number) => void;
  settle: () => void;
};

/** `isBusy` is false for one that goes on like all others. */
export type Turn = { deeds: readonly Deed[]; isBusy: boolean };

export const AS_USUAL: Turn = { deeds: [], isBusy: false };
export const BUSY: Turn = { deeds: [], isBusy: true };
