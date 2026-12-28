import { CATALOGUE, type Entry } from "@rookmarch/client/armoury/catalogue";
import { ExhibitType } from "@rookmarch/client/armoury/exhibit";
import type { HandWeapon } from "@rookmarch/shared/combat/arsenal";
import { gearOf, KITS } from "@rookmarch/shared/combat/kits";
import { TEAMS } from "@rookmarch/shared/team";

const CARRIED: ReadonlySet<HandWeapon> = new Set(
  TEAMS.flatMap((team) =>
    KITS.flatMap((kit) => {
      const { first, second } = gearOf({ team, kit });
      return second === null ? [first] : [first, second];
    }),
  ),
);

/** Whether no class has it, so that it can only be bought on the Night Shift. */
export function isOnlyAtNight({ exhibit }: Entry): boolean {
  return exhibit.type === ExhibitType.weapon && !CARRIED.has(exhibit.weapon);
}

/** What people carry into battle, and what is only sold at night. */
export const BATTLE_ARMS: readonly Entry[] = CATALOGUE.weapons.filter((entry) => !isOnlyAtNight(entry));
export const NIGHT_ARMS: readonly Entry[] = CATALOGUE.weapons.filter(isOnlyAtNight);

/** The role of what somebody has built out of what lay about. */
const WONDER = "Wonder";

export function isInvention({ role }: Entry): boolean {
  return role === WONDER;
}
