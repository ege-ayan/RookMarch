import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { KillMeans } from "@rookmarch/shared/protocol/server-message";

import { type Battle, FIRST_FOE_ID } from "../match/battle.ts";
import type { Shooter } from "../match/projectiles.ts";
import { type Deed, DeedKind } from "./tricks/trick.ts";
import type { Zombie } from "./zombie.ts";

/** Carries out what one of the dead does to walls and people. `force` is how hard it does that, next to the first push. */
export function commit(battle: Battle, deed: Exclude<Deed, { kind: typeof DeedKind.summon }>, force: number): void {
  const { zombie } = deed;
  if (deed.kind === DeedKind.breach) {
    battle.explodeFor(shooterOf(zombie), Weapon.horns, deed.place);
    return;
  }
  const victim = battle.fighters.find(({ id }) => id === deed.preyId);
  if (victim !== undefined) {
    const cause = { means: KillMeans.mauled, weapon: null, part: null };
    const wound = { from: zombie.feet, victimId: victim.id, damage: deed.damage * force };
    battle.injure({ shooter: shooterOf(zombie), ...wound, ...cause });
    if (!battle.standings.isOver) {
      victim.shove(deed.push);
    }
  }
}

export function shooterOf({ id }: Zombie): Shooter {
  return { id: FIRST_FOE_ID + id, team: null, tankId: null };
}
