import type { Score } from "./score.ts";

/** Something to play again and again, as its last bar leads into its first. */
export type Piece = {
  beatsPerMinute: number;
  beatsPerBar: number;
  bars: number;
  /** Heard from an old record, not from a hall. */
  isOnGramophone?: boolean;
  write: (score: Score) => void;
};
