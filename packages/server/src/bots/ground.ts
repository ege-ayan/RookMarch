import type { Position } from "@rookmarch/shared/movement/collision";

/** What a way can be found over, in the cells of `WalkGrid`. */
export type Ground = {
  /** The middle of a cell, on its floor. */
  placeOf: (cell: number) => Position;
  needsJump: (from: number, to: number) => boolean;
  /** The cells that can be entered from a cell. */
  waysFrom: (cell: number) => number[];
  /** What it takes to get from a cell into one beside it, 0 where nobody gets through. */
  costOf: (from: number, to: number) => number;
  isStraight: (from: Position, to: Position) => boolean;
};
