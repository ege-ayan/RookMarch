import { Weapon } from "../combat/arsenal.ts";
import { Team } from "../team.ts";

/** How it stands with someone. Those who are down can be helped up, and the dead come back once it is quiet. */
export const Fate = { up: 0, down: 1, dead: 2 } as const;
export type Fate = (typeof Fate)[keyof typeof Fate];
export const FATES: readonly Fate[] = Object.values(Fate);

/** Whoever is this near to someone who is down can help them up, in metres. */
export const HELP_METRES = 2.2;

/** What is left to somebody who is down, whatever they carry. */
export const LAST_PISTOLS = {
  [Team.allies]: Weapon.colt,
  [Team.axis]: Weapon.luger,
  [Team.comintern]: Weapon.tokarev,
} as const;
