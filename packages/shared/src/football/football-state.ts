import type { Team } from "../team.ts";
import type { Ball } from "./ball.ts";

/** How a match of football stands on the pitch. */
export type FootballState = {
  /** Null from when the bomb has gone off until the next one falls. */
  ball: Ball | null;
  /** How much the bomb has taken, from 0 up to `MOST_STRAIN`, at which it goes off. */
  strain: number;
  /** The tick at which the next one falls, 0 while there is one. */
  nextAt: number;
};

/** A team has scored. `scorerId` is who touched the bomb last, of the other team for an own goal. Null for nobody. */
export type GoalNews = { team: Team; scorerId: number | null; isOwnGoal: boolean };
