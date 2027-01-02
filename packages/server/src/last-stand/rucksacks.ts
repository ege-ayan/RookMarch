import {
  drawFinds,
  Find,
  type Finds,
  hasFind,
  listFinds,
  NO_FINDS,
  withFind,
} from "@rookmarch/shared/last-stand/finds";
import { Drink } from "@rookmarch/shared/night/drinks";

import type { Random } from "../bots/aim.ts";
import type { Fighter } from "../match/fighter.ts";

/** Finds that a player has to predict do the same as a drink of the night. */
const AS_DRINKS: ReadonlyMap<Find, Drink> = new Map<Find, Drink>([
  [Find.vest, Drink.stoneFence],
  [Find.boots, Drink.moscowMule],
  [Find.coffee, Drink.irishCoffee],
]);

/** What each of the people has found, and what they can choose from. */
export class Rucksacks {
  /** By the ids of people. */
  readonly #held = new Map<number, Finds>();
  readonly #offers = new Map<number, Finds>();

  findsOf(playerId: number): Finds {
    return this.#held.get(playerId) ?? NO_FINDS;
  }

  /** Nothing for somebody who has nothing to choose. */
  offerTo(playerId: number): Finds {
    return this.#offers.get(playerId) ?? NO_FINDS;
  }

  has(playerId: number, find: Find): boolean {
    return hasFind(this.findsOf(playerId), find);
  }

  /** Lets each of them choose, from other things than the others. */
  offer(fighters: readonly Fighter[], random: Random): void {
    for (const { id } of fighters) {
      this.#offers.set(id, drawFinds(this.findsOf(id), fighters.length, random));
    }
  }

  /** False for something that was not offered to them. */
  take(fighter: Fighter, find: Find): boolean {
    const { id } = fighter;
    if (!hasFind(this.offerTo(id), find)) {
      return false;
    }
    this.#offers.delete(id);
    this.#held.set(id, withFind(this.findsOf(id), find));
    if (fighter.isAlive) {
      this.#apply(fighter, find);
    }
    return true;
  }

  /** Whoever has not chosen by now takes what comes to hand. */
  settle(fighters: readonly Fighter[], random: Random): void {
    for (const fighter of fighters) {
      const offered = listFinds(this.offerTo(fighter.id));
      const find = offered[Math.floor(random() * offered.length)];
      if (find !== undefined) {
        this.take(fighter, find);
      }
    }
    this.#offers.clear();
  }

  /** Gives somebody back what they had, as they come back with nothing but their loadout. */
  equip(fighter: Fighter): void {
    for (const find of listFinds(this.findsOf(fighter.id))) {
      this.#apply(fighter, find);
    }
  }

  /** Somebody else may come in with the number of whoever has left. */
  forgetAllBut(fighters: readonly Fighter[]): void {
    const ids = new Set(fighters.map(({ id }) => id));
    for (const finds of [this.#held, this.#offers]) {
      for (const id of Array.from(finds.keys()).filter((one) => !ids.has(one))) {
        finds.delete(id);
      }
    }
  }

  #apply(fighter: Fighter, find: Find): void {
    const drink = AS_DRINKS.get(find);
    if (drink !== undefined) {
      fighter.drink(drink);
    }
    if (find === Find.bandolier) {
      fighter.loadUp();
    }
    if (find === Find.bandolier || find === Find.boots) {
      fighter.takeThrown();
    }
  }
}
