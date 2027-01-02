import { Find } from "@rookmarch/shared/last-stand/finds";
import { STAND_TICKS } from "@rookmarch/shared/last-stand/pushes";
import type { Defender } from "@rookmarch/shared/last-stand/stand-state";
import type { Position } from "@rookmarch/shared/movement/collision";
import { FIRST_ARMS } from "@rookmarch/shared/night/first-arms";
import { Fate } from "@rookmarch/shared/night/night-state";

import type { Battle } from "../match/battle.ts";
import type { Fighter } from "../match/fighter.ts";
import type { Rucksacks } from "./rucksacks.ts";

const HELP_METRES = 2.2;
/** What somebody has who was helped up, or got up by a kill. */
const HEALTH = 60;
/** What everybody gets after a push, and at the next position. */
const FREE_MAGAZINES = 2;
/** How much faster somebody with bandages helps others up. */
const BANDAGED_PACE = 2;
/** Whoever is dead waits until the push is over or the march, which comes much sooner than this. */
const UNTIL_CALLED = 0xffff;

type Casualty = { until: number; helpTicks: number; hasHope: boolean };

/** What becomes of people who are down or dead. */
export class Aid {
  readonly #battle: Battle;
  readonly #rucksacks: Rucksacks;
  /** Those who are down, by their ids. */
  readonly #casualties = new Map<number, Casualty>();
  /** Those who have already got up by a kill in this push. */
  readonly #spent = new Set<number>();

  constructor(battle: Battle, rucksacks: Rucksacks) {
    this.#battle = battle;
    this.#rucksacks = rucksacks;
  }

  /** Whether anybody stands, or could still get up without a friend. */
  get hasHope(): boolean {
    return this.#battle.fighters.some(({ id, isAlive, isDown }) => {
      return isAlive && (!isDown || this.#casualties.get(id)?.hasHope === true);
    });
  }

  get defenders(): Omit<Defender, "vote" | "finds" | "offer">[] {
    return this.#battle.fighters.map(({ id, isAlive, isDown }) => {
      const { until = 0, helpTicks = 0, hasHope = false } = (isDown ? this.#casualties.get(id) : undefined) ?? {};
      const fate = isDown ? Fate.down : Fate.up;
      const revival = Math.min(1, helpTicks / STAND_TICKS.help);
      return { playerId: id, fate: isAlive ? fate : Fate.dead, until, revival, hasHope };
    });
  }

  layDown(victim: Fighter): void {
    const { tick, fighters } = this.#battle;
    const hasHope = fighters.length === 1 && !this.#spent.has(victim.id);
    const ticks = hasHope ? STAND_TICKS.secondWind : STAND_TICKS.bleeding;
    this.#casualties.set(victim.id, { until: tick + ticks, helpTicks: 0, hasHope });
    victim.goDown(FIRST_ARMS.pistols[victim.team]);
  }

  /** Somebody has laid one of the dead to rest. */
  killed(killer: Fighter): void {
    if (killer.isDown && this.#casualties.get(killer.id)?.hasHope === true) {
      this.#spent.add(killer.id);
      this.#raise(killer, HEALTH);
    }
  }

  /** Lets those bleed who are down, or be helped. True when anything of that can be seen. */
  step(): boolean {
    let hasChanged = false;
    for (const victim of this.#battle.fighters) {
      const casualty = this.#casualties.get(victim.id);
      if (victim.isDown && casualty !== undefined) {
        hasChanged = this.#tend(victim, casualty) || hasChanged;
      }
    }
    return hasChanged;
  }

  #tend(victim: Fighter, casualty: Casualty): boolean {
    const { fighters, tick } = this.#battle;
    const helpers = fighters.filter((other) => {
      return other.isUsing && !other.isDown && other !== victim && metresBetween(victim, other) < HELP_METRES;
    });
    const isHelped = helpers.length > 0;
    const isBandaged = helpers.some(({ id }) => this.#rucksacks.has(id, Find.bandages));
    const before = casualty.helpTicks;
    casualty.helpTicks = isHelped ? before + (isBandaged ? BANDAGED_PACE : 1) : 0;
    if (casualty.helpTicks >= STAND_TICKS.help) {
      this.#raise(victim, HEALTH);
    } else if (!isHelped && tick >= casualty.until) {
      this.#casualties.delete(victim.id);
      this.#battle.giveUp(victim);
      victim.wait(UNTIL_CALLED);
    }
    return casualty.helpTicks !== before || !victim.isDown;
  }

  /** Somebody else may come in with the id of whoever has left. */
  forget(playerId: number): void {
    this.#casualties.delete(playerId);
    this.#spent.delete(playerId);
  }

  /** A push or a march is over: everybody gets up, comes back and finds ammunition. */
  relieve(fullHealth: number): void {
    this.#spent.clear();
    for (const fighter of this.#battle.fighters) {
      if (fighter.isDown) {
        this.#raise(fighter, fullHealth);
      }
      if (fighter.isAlive) {
        fighter.loadUp(this.#rucksacks.has(fighter.id, Find.bandolier) ? undefined : FREE_MAGAZINES);
        fighter.takeThrown();
      }
      fighter.wait(1);
    }
  }

  #raise(fighter: Fighter, health: number): void {
    this.#casualties.delete(fighter.id);
    fighter.getUp(health);
  }
}

function metresBetween({ soldier: one }: Fighter, { soldier: other }: Fighter): number {
  const [x, y, z]: Position = one.body.feet;
  const [toX, toY, toZ] = other.body.feet;
  return Math.hypot(toX - x, toY - y, toZ - z);
}
