import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { BLAZE } from "@rookmarch/shared/combat/blaze";
import type { Position } from "@rookmarch/shared/movement/collision";
import { KillMeans } from "@rookmarch/shared/protocol/server-message";

import type { Fire } from "./field-work.ts";
import type { Combatant, Shooter } from "./projectiles.ts";

/** Up or down, as nobody upstairs stands in it. */
const HEIGHT_METRES = 1.6;
const DAMAGE = 11;
const DAMAGE_TICKS = 15;

type Blaze = { place: Position; until: number; arsonist: Shooter };

/** What burns on the ground where bottles have broken. */
export class Blazes {
  #blazes: Blaze[] = [];

  add(arsonist: Shooter, place: Position, tick: number): void {
    this.#blazes.push({ arsonist, place, until: tick + BLAZE.ticks });
  }

  /** Hurts whoever stands in it, but no friends unless weapons do that too. */
  step(tick: number, combatants: readonly Combatant[], { injure, hasFriendlyFire }: Fire): void {
    this.#blazes = this.#blazes.filter(({ until }) => until > tick);
    if (tick % DAMAGE_TICKS !== 0) {
      return;
    }
    for (const { arsonist, place } of this.#blazes) {
      for (const victim of combatants) {
        const isFairGame = victim.id === arsonist.id || victim.team !== arsonist.team || hasFriendlyFire;
        if (isFairGame && !victim.isSheltered && isInside(place, victim.feet)) {
          const cause = { means: KillMeans.blast, weapon: Weapon.molotov, part: null };
          injure({ shooter: arsonist, from: place, victimId: victim.id, damage: DAMAGE, ...cause });
        }
      }
    }
  }
}

function isInside(place: Position, [x, y, z]: Position): boolean {
  return Math.hypot(place[0] - x, place[2] - z) < BLAZE.metres && Math.abs(place[1] - y) < HEIGHT_METRES;
}
