import { TICKS_PER_SECOND } from "./rules.ts";
import { Team } from "./team.ts";

/** The first team with this many points wins. */
export const POINTS_TO_WIN = 150;
/** After this long the leading team wins. */
export const MATCH_TICKS = TICKS_PER_SECOND * 60 * 15;
/** How long everyone looks at the result before the next match begins. */
export const INTERMISSION_TICKS = TICKS_PER_SECOND * 15;

/** Points for what was destroyed with someone in it, beyond those for each of them. */
export const WRECK_POINTS = { tank: 3, plane: 2 } as const;

export type Score = { playerId: number; points: number; kills: number; deaths: number };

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

/** The team with more points, null while neither has. */
export function leaderOf({ points }: Pick<Standings, "points">): Team | null {
  if (points[Team.allies] === points[Team.axis]) {
    return null;
  }
  return points[Team.allies] > points[Team.axis] ? Team.allies : Team.axis;
}
