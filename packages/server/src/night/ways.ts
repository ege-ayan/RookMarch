import type { Goal } from "./flow.ts";
import type { Zombie } from "./zombie.ts";

/** How the dead find to people. */
export type Ways = {
  /** How many steps it is from a node to the nearest goal. */
  stepsFrom: (node: number) => number;
  /** The node that one of them goes to next from there, `NOWHERE` at a goal or if cut off. */
  nextFrom: (node: number, zombie: Pick<Zombie, "side" | "lane">) => number;
  /** Works them out at once, so that somebody can be raised right after. */
  scout: (goals: readonly Goal[]) => void;
  /** Lets a tick pass. */
  step: (goalsNow: () => readonly Goal[]) => void;
};
