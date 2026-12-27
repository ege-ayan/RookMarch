import type { Position } from "@rookmarch/shared/movement/collision";

import type { Prey } from "../horde.ts";
import type { Zombie } from "../zombie.ts";

/** What one of the dead has done that the rest of the night has to know of. */
export const DeedKind = { summon: 0, burst: 1, breach: 2, shell: 3, maul: 4 } as const;
export type DeedKind = (typeof DeedKind)[keyof typeof DeedKind];

export type Deed =
  | { kind: typeof DeedKind.summon; zombie: Zombie }
  | { kind: typeof DeedKind.burst; zombie: Zombie }
  /** Breaks through whatever is there. */
  | { kind: typeof DeedKind.breach; zombie: Zombie; place: Position }
  | { kind: typeof DeedKind.shell; zombie: Zombie; target: Position }
  /** Hurts somebody and throws them off their feet, in metres per second. */
  | { kind: typeof DeedKind.maul; zombie: Zombie; preyId: number; damage: number; push: Position | null };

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
  face: (goal: Position) => void;
  /** Moves it as far as the ground lets it. */
  shift: (byX: number, byZ: number) => void;
  settle: () => void;
};

/** `isBusy` is false for one that goes on like all others. */
export type Turn = { deeds: readonly Deed[]; isBusy: boolean };

export const AS_USUAL: Turn = { deeds: [], isBusy: false };
export const BUSY: Turn = { deeds: [], isBusy: true };
