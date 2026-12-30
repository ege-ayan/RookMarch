import type { HandWeapon } from "@rookmarch/shared/combat/arsenal";
import { heldWeapon } from "@rookmarch/shared/combat/soldier";
import { Drink, hasDrink } from "@rookmarch/shared/night/drinks";
import { HEAT_TICKS, heatAfter, killsFor } from "@rookmarch/shared/night/heat";
import { BLEEDING_SECONDS, Fate, type Survivor } from "@rookmarch/shared/night/night-state";
import { isUseful, type Offer, OfferKind, priceOf } from "@rookmarch/shared/night/stores";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import type { Fighter } from "../match/fighter.ts";

/** Everybody has this much at first, and whoever comes later as much more as others have earned until then. */
const FIRST_POINTS = { start: 500, perWave: 2400 } as const;
/** How long someone alone has to get up by a kill, and how soon a Corpse Reviver works. */
const SECOND_WIND_TICKS = TICKS_PER_SECOND * 15;
const REVIVER_TICKS = TICKS_PER_SECOND * 4;

/** How someone who is down can still get up without a friend. */
export const Hope = { none: 0, kill: 1, drink: 2 } as const;
export type Hope = (typeof Hope)[keyof typeof Hope];

/** How one of the people is doing in this night. */
export class Person {
  /** With fractions, as bounties are shared. */
  points: number;
  /** For how long someone has been helping them up. */
  helpTicks = 0;
  /** For how long they have been out in the snow. */
  strayTicks = 0;
  /** The tick at which they die if nobody helps them, or get up by themselves. */
  until = 0;
  hope: Hope = Hope.none;
  /** How far a streak of kills has got them. */
  heat = 0;
  /** The tick at which they lose a step of that. */
  coolsAt = 0;
  /** How many kills their streak has, as far as it still counts. */
  #kills = 0;
  readonly #polish = new Map<HandWeapon, number>();
  /** How often they went down in this wave. */
  #falls = 0;
  #hasUsedWind = false;

  constructor(wave: number) {
    this.points = FIRST_POINTS.start + FIRST_POINTS.perWave * (wave - 1);
  }

  /** How often one of their weapons has been polished. It stays so, even if they lay it down. */
  polishOf(weapon: HandWeapon | null): number {
    return weapon === null ? 0 : (this.#polish.get(weapon) ?? 0);
  }

  /** They have laid one to rest, which makes them hit harder for a while. */
  warmUp(tick: number): void {
    this.#kills += 1;
    this.heat = heatAfter(this.#kills);
    this.coolsAt = this.heat === 0 ? 0 : tick + HEAT_TICKS;
  }

  /** True when a streak has worn off by a step. */
  coolDown(tick: number): boolean {
    const isDue = this.heat > 0 && tick >= this.coolsAt;
    if (isDue) {
      this.heat -= 1;
      this.#kills = killsFor(this.heat);
      this.coolsAt = this.heat === 0 ? 0 : tick + HEAT_TICKS;
    }
    return isDue;
  }

  goDown({ soldier }: Fighter, tick: number, isAlone: boolean): void {
    this.helpTicks = 0;
    if (hasDrink(soldier.drinks, Drink.corpseReviver)) {
      this.hope = Hope.drink;
      this.until = tick + REVIVER_TICKS;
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

  /** A wave is over. Whoever is alone may get up by a kill again. */
  rest(): void {
    this.#falls = 0;
    this.#hasUsedWind = false;
  }

  /** Takes the points, if they have so many. */
  pay(points: number): boolean {
    const canPay = this.points >= points;
    this.points -= canPay ? points : 0;
    return canPay;
  }

  /**
   * Hands over what they want and takes the points. False if they cannot have it. What is more than something for
   * themselves is up to the shop.
   */
  buy(fighter: Fighter, offer: Offer): boolean {
    const weapon = heldWeapon(fighter.soldier.arms);
    const customer = { soldier: fighter.soldier, polish: this.polishOf(weapon) };
    if (!(isUseful(offer, customer) && this.pay(priceOf(offer, customer)))) {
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
      case OfferKind.drink:
        fighter.drink(offer.drink);
        break;
      case OfferKind.polish:
        this.#polish.set(weapon, customer.polish + 1);
        break;
      case OfferKind.throwable:
        fighter.throwInstead(offer.weapon);
        break;
      case OfferKind.lot:
      case OfferKind.call:
      case OfferKind.repair:
        break;
    }
    return true;
  }

  asTold({ id, isAlive, isDown, soldier }: Fighter, ticksToHelp: number): Survivor {
    const { first, second, blade } = soldier.arms.weapons;
    const standing = isDown ? Fate.down : Fate.up;
    return {
      playerId: id,
      points: Math.floor(this.points),
      fate: isAlive ? standing : Fate.dead,
      until: isDown ? this.until : 0,
      revival: isDown ? Math.min(1, this.helpTicks / ticksToHelp) : 0,
      hasHope: isDown && this.hope !== Hope.none,
      polish: { first: this.polishOf(first), second: this.polishOf(second), blade: this.polishOf(blade) },
      heat: this.heat,
      coolsAt: this.coolsAt,
    };
  }
}
