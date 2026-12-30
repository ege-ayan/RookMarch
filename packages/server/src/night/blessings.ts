import { BOON_TICKS, Boon } from "@rookmarch/shared/night/boons";
import { isHeavy, isSpecial, ZombieAction } from "@rookmarch/shared/night/zombie-kinds";
import { FallMeans } from "@rookmarch/shared/protocol/night-messages";

import type { Shift } from "./shift.ts";
import type { Shop } from "./shop.ts";

/** What everybody gets for a quiet night, and on payday. */
const POINTS = { quiet: 400, payday: 750 } as const;

/** What the dead leave behind, and what it does for everybody. */
export class Blessings {
  readonly #shift: Shift;
  readonly #shop: Shop;

  constructor(shift: Shift, shop: Shop) {
    this.#shift = shift;
    this.#shop = shop;
  }

  step(): void {
    const { battle, boons, gifts, standing } = this.#shift;
    const places = standing.map(({ soldier }) => soldier.body.feet);
    const { taken, hasChanged } = gifts.take(places, battle.tick);
    for (const boon of taken) {
      this.#grant(boon);
    }
    const over = Array.from(boons).filter(([, until]) => until <= battle.tick);
    for (const [boon] of over) {
      boons.delete(boon);
    }
    this.#shift.isStale ||= hasChanged || over.length > 0;
  }

  #grant(boon: Boon): void {
    if (BOON_TICKS[boon] > 0) {
      this.#shift.bless(boon);
    }
    switch (boon) {
      case Boon.fullLoad:
        this.#shop.supply();
        break;
      case Boon.quiet:
        this.#sendToBed();
        this.#payAll(POINTS.quiet);
        break;
      case Boon.goodAsNew:
        this.#shop.repair();
        break;
      case Boon.coldSnap:
        this.#shift.horde.enchant(ZombieAction.stunned, BOON_TICKS[boon]);
        break;
      case Boon.payday:
        this.#payAll(POINTS.payday);
        break;
      case Boon.sureShot:
      case Boon.doublePay:
      case Boon.ironSkin:
        break;
    }
  }

  #payAll(points: number): void {
    for (const { id } of this.#shift.battle.fighters) {
      this.#shift.personOf(id).points += points;
    }
  }

  /** All ordinary ones lie down again. */
  #sendToBed(): void {
    for (const zombie of Array.from(this.#shift.horde.zombies)) {
      if (!(isHeavy(zombie.kind) || isSpecial(zombie.kind))) {
        this.#shift.lose(zombie, FallMeans.shot);
      }
    }
  }
}
