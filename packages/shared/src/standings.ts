import type { Title } from "./honours.ts";
import { TICKS_PER_SECOND } from "./rules.ts";
import { TEAMS, type Team } from "./team.ts";

/** The first team with this many points wins. */
export const POINTS_TO_WIN = 150;
/** After this long the leading team wins. */
export const MATCH_TICKS = TICKS_PER_SECOND * 60 * 15;
/** How long everyone looks at the result before the next match begins. */
export const INTERMISSION_TICKS = TICKS_PER_SECOND * 15;

/** Points for what was destroyed with someone in it, beyond those for each of them. */
export const WRECK_POINTS = { tank: 3, plane: 2 } as const;

/** `title` is what they have made a name for themselves with in this match, null for nothing yet. */
export type Score = { playerId: number; points: number; kills: number; deaths: number; title: Title | null };

/** How a match stands. */
export type Standings = {
  /** The result is shown and nothing counts any more. */
  isOver: boolean;
  /** The tick at which the match ends, or the next one begins once it is over. */
  endsAt: number;
  points: Readonly<Record<Team, number>>;
  /** Everyone in the match, in no particular order. */
  scores: readonly Score[];
};

/** The team with more points than any other, null while there is none. */
export function leaderOf({ points }: Pick<Standings, "points">): Team | null {
  const most = Math.max(...TEAMS.map((team) => points[team]));
  const [leader = null, ...equals] = TEAMS.filter((team) => points[team] === most);
  return equals.length === 0 ? leader : null;
}
