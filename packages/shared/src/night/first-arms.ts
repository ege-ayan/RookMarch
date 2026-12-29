import { Weapon } from "#/combat/arsenal.ts";
import { Team } from "#/team.ts";

/** What everybody has when a night begins, whatever they like to carry into battle. */
export const FIRST_ARMS = {
  pistols: { [Team.allies]: Weapon.colt, [Team.axis]: Weapon.luger, [Team.comintern]: Weapon.tokarev },
  blade: Weapon.knife,
  thrown: Weapon.grenade,
} as const;
