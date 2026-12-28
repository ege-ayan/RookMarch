import { BLEEDING_SECONDS, Fate, type Survivor } from "@rookmarch/shared/night/night-state";
import { hasRation, Ration } from "@rookmarch/shared/night/rations";
import { isUseful, MOST_TUNING, type Offer, OfferKind, priceOf } from "@rookmarch/shared/night/stores";
import { hourOf, WAVES_PER_HOUR } from "@rookmarch/shared/night/waves";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import type { Fighter } from "../match/fighter.ts";

/**
 * Everybody has this much at first, and whoever comes later this much more for each wave that they have missed. The
 * armourer has worked for them once for each hour.
 */
const FIRST_POINTS = { start: 500, perWave: 300, laterPerWave: 550 } as const;
/** How long someone alone has to get up by a kill, and how soon smelling salts work. */
const SECOND_WIND_TICKS = TICKS_PER_SECOND * 15;
const SALTS_TICKS = TICKS_PER_SECOND * 4;

/** How many walls of sandbags the mason sells at a time. */
const SANDBAGS = 2;

/** How someone who is down can still get up without a friend. */
export const Hope = { none: 0, kill: 1, salts: 2 } as const;
export type Hope = (typeof Hope)[keyof typeof Hope];

/** How one of the people is doing in this night. */
export class Person {
  /** With fractions, as bounties are shared. */
  points: number;
  tuning: number;
  /** For how long someone has been helping them up. */
  helpTicks = 0;
  /** For how long they have been out in the fields. */
  strayTicks = 0;
  /** The tick at which they die if nobody helps them, or get up by themselves. */
  until = 0;
  hope: Hope = Hope.none;
  /** How often they went down in this wave. */
  #falls = 0;
  #saltsBought = 0;
  #hasUsedCharm = false;
  #hasUsedWind = false;

  constructor(wave: number) {
    const missed = wave - 1;
    const early = Math.min(missed, WAVES_PER_HOUR);
    this.points = FIRST_POINTS.start + FIRST_POINTS.perWave * early + FIRST_POINTS.laterPerWave * (missed - early);
    this.tuning = Math.min(MOST_TUNING, hourOf(wave) - 1);
  }

  /** True once in a wave for whoever has a lucky charm. */
  usesCharm({ soldier }: Fighter): boolean {
    const isSaved = !this.#hasUsedCharm && hasRation(soldier.rations, Ration.charm);
    this.#hasUsedCharm ||= isSaved;
    return isSaved;
  }

  goDown({ soldier }: Fighter, tick: number, isAlone: boolean): void {
    this.helpTicks = 0;
    if (hasRation(soldier.rations, Ration.salts)) {
      this.hope = Hope.salts;
      this.until = tick + SALTS_TICKS;
    } else if (isAlone && !this.#hasUsedWind) {
      this.#hasUsedWind = true;
      this.hope = Hope.kill;
      this.until = tick + SECOND_WIND_TICKS;
    } else {
      this.hope = Hope.none;
      const seconds = BLEEDING_SECONDS[Math.min(this.#falls, BLEEDING_SECONDS.length - 1)] ?? 0;
      this.until = tick + seconds * TICKS_PER_SECOND;
    }
    this.#falls += 1;
  }

  /** A wave is over. */
  rest(): void {
    this.#falls = 0;
    this.#hasUsedCharm = false;
  }

  /** Takes the points, if they have so many. */
  pay(points: number): boolean {
    const canPay = this.points >= points;
    this.points -= canPay ? points : 0;
    return canPay;
  }

  /**
   * Hands over what they want and takes the points. False if they cannot have it. What is more than something for
   * themselves is up to the night.
   */
  buy(fighter: Fighter, offer: Offer): boolean {
    const customer = { soldier: fighter.soldier, tuning: this.tuning, saltsBought: this.#saltsBought };
    const price = priceOf(offer, customer);
    if (!(isUseful(offer, customer) && this.pay(price))) {
      return false;
    }
    switch (offer.kind) {
      case OfferKind.spares:
        fighter.loadUp();
        break;
      case OfferKind.thrown:
        fighter.takeThrown();
        break;
      case OfferKind.weapon:
        fighter.takeUp(offer.weapon);
        break;
      case OfferKind.ration:
        fighter.eat(offer.ration);
        this.#saltsBought += offer.ration === Ration.salts ? 1 : 0;
        break;
      case OfferKind.tuning:
        this.tuning += 1;
        break;
      case OfferKind.throwable:
        fighter.throwInstead(offer.weapon);
        break;
      case OfferKind.sandbags:
        fighter.sandbags += SANDBAGS;
        break;
      case OfferKind.lot:
      case OfferKind.call:
      case OfferKind.repair:
        break;
    }
    return true;
  }

  asTold({ id, isAlive, isDown }: Fighter, ticksToHelp: number): Survivor {
    const standing = isDown ? Fate.down : Fate.up;
    return {
      playerId: id,
      points: Math.floor(this.points),
      fate: isAlive ? standing : Fate.dead,
      until: isDown ? this.until : 0,
      revival: isDown ? Math.min(1, this.helpTicks / ticksToHelp) : 0,
      hasHope: isDown && this.hope !== Hope.none,
      tuning: this.tuning,
      saltsBought: this.#saltsBought,
    };
  }
}
