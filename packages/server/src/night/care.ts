import { fullHealth } from "@rookmarch/shared/combat/soldier";
import type { Position } from "@rookmarch/shared/movement/collision";
import { Drink, hasDrink } from "@rookmarch/shared/night/drinks";
import { KillMeans } from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import { FIRST_FOE_ID } from "../match/battle.ts";
import type { Fighter } from "../match/fighter.ts";
import { Hope, type Person } from "./person.ts";
import type { Shift } from "./shift.ts";

/** Those who are dead wait for the end of the wave, which nobody knows. */
const UNTIL_CALLED = 0xffff;

/** What everybody gets for a wave that is over, and whoever has helped someone up. */
const WAGES = { wave: 250, perWave: 50, help: 100 } as const;
/** What everybody finds after a wave, so that nobody is ever helpless. */
const FREE_MAGAZINES = 2;

/** Outside of the grounds there is only snow: whoever stays there is hurt again and again. */
const STRAY = { fromTicks: TICKS_PER_SECOND * 5, everyTicks: TICKS_PER_SECOND / 2, damage: 12 } as const;

const HELP = { metres: 2.2, ticks: TICKS_PER_SECOND * 4, quickTicks: TICKS_PER_SECOND * 2, health: 60 } as const;
export const HELP_TICKS = HELP.ticks;

/** What becomes of people who are down, lost or tired. */
export class Care {
  readonly #shift: Shift;

  constructor(shift: Shift) {
    this.#shift = shift;
  }

  /** Whether anybody stands, or could still get up without a friend. */
  get hasHope(): boolean {
    return this.#shift.battle.fighters.some(({ id, isAlive, isDown }) => {
      return isAlive && (!isDown || this.#shift.personOf(id).hope !== Hope.none);
    });
  }

  step(): void {
    const { fighters, tick } = this.#shift.battle;
    for (const fighter of fighters) {
      this.#shift.isStale ||= this.#shift.personOf(fighter.id).coolDown(tick);
      if (fighter.isDown) {
        this.#tend(fighter);
      }
      this.#punishStraying(fighter);
    }
  }

  /** Lets somebody bleed who is down, and be helped by whoever stands beside them and holds the key. */
  #tend(victim: Fighter): void {
    const { fighters, tick } = this.#shift.battle;
    const person = this.#shift.personOf(victim.id);
    const helper = fighters.find((other) => {
      return other.isUsing && !other.isDown && other !== victim && metresBetween(victim, other) < HELP.metres;
    });
    const before = person.helpTicks;
    // Whoever is quick does the work of two.
    const isQuick = helper !== undefined && hasDrink(helper.soldier.drinks, Drink.corpseReviver);
    person.helpTicks = helper === undefined ? 0 : before + (isQuick ? HELP.ticks / HELP.quickTicks : 1);
    if (helper !== undefined && person.helpTicks >= HELP.ticks) {
      this.#shift.personOf(helper.id).points += WAGES.help;
      victim.getUp(HELP.health);
    } else if (helper === undefined && tick >= person.until) {
      this.#endHope(victim, person);
    }
    this.#shift.isStale ||= before !== person.helpTicks || !victim.isDown;
  }

  /** The time of someone is over who is down. */
  #endHope(victim: Fighter, person: Person): void {
    if (person.hope === Hope.drink) {
      victim.useUp(Drink.corpseReviver);
      victim.getUp(HELP.health);
    } else {
      this.#shift.battle.giveUp(victim);
      victim.wait(UNTIL_CALLED);
    }
  }

  #punishStraying({ id, isAlive, isDown, soldier }: Fighter): void {
    const person = this.#shift.personOf(id);
    const { feet } = soldier.body;
    person.strayTicks = !isAlive || isDown || this.#isInside(feet) ? 0 : person.strayTicks + 1;
    if (person.strayTicks > STRAY.fromTicks && person.strayTicks % STRAY.everyTicks === 0) {
      const shooter = { id: FIRST_FOE_ID, team: null, tankId: null };
      const injury = { from: feet, victimId: id, damage: STRAY.damage, part: null };
      this.#shift.battle.injure({ shooter, ...injury, means: KillMeans.mauled, weapon: null });
    }
  }

  #isInside([east, , south]: Position): boolean {
    const { x, z, width, depth } = this.#shift.plan.area;
    return east >= x && east <= x + width && south >= z && south <= z + depth;
  }

  /** A wave is over: everybody is paid, gets up and comes back. */
  payOff(): void {
    const { battle, wave } = this.#shift;
    for (const fighter of battle.fighters) {
      const person = this.#shift.personOf(fighter.id);
      person.rest();
      person.points += WAGES.wave + WAGES.perWave * wave;
      if (fighter.isDown) {
        fighter.getUp(fullHealth(fighter.soldier));
      }
      fighter.loadUp(FREE_MAGAZINES);
      fighter.takeThrown();
      fighter.wait(1);
    }
  }
}

function metresBetween({ soldier: one }: Fighter, { soldier: other }: Fighter): number {
  const [x, y, z] = one.body.feet;
  const [toX, toY, toZ] = other.body.feet;
  return Math.hypot(toX - x, toY - y, toZ - z);
}
