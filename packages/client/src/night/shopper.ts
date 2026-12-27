import { gearOf } from "@rookmarch/shared/combat/kits";
import type { Soldier } from "@rookmarch/shared/combat/soldier";
import type { NightPlan } from "@rookmarch/shared/maps/game-map";
import { counterInReach, doorOffers } from "@rookmarch/shared/night/doors";
import { Fate, type NightState, type Survivor } from "@rookmarch/shared/night/night-state";
import { isUseful, OFFERS, priceOf } from "@rookmarch/shared/night/stores";
import type { Purchase } from "@rookmarch/shared/protocol/client-message";

import { describedOffer, describedShare, doorSign, STORE_NAMES } from "../hud/store-names.ts";

export type HudOffer = {
  name: string;
  effect: string | null;
  price: number;
  /** Whether it would do anything for them, and whether they have the points for it. */
  isUseful: boolean;
  isAffordable: boolean;
};

/** A store or a closed door within reach. The offers are shown once somebody has turned to it. */
export type HudStore = { name: string; offers: readonly HudOffer[] | null };

/** Which keys were pressed since the last frame. */
export type Presses = { use: boolean; number: number | null };

type Shown = { hud: HudStore | null; purchase: Purchase | null };

type Counters = Pick<NightPlan, "stores" | "doors">;

/** Somebody in front of a store or a closed door: turns to it with a key and pays with the numbers. */
export class Shopper {
  readonly #counters: Counters;
  #isOpen = false;

  constructor(counters: Counters) {
    this.#counters = counters;
  }

  get isOpen(): boolean {
    return this.#isOpen;
  }

  /** Goes on by a frame. `soldier` is null for someone who is not on foot. */
  visit(soldier: Soldier | null, night: NightState | null, selfId: number, presses: Presses): Shown {
    const self = night?.survivors.find(({ playerId }) => playerId === selfId);
    const doors = night?.doors ?? [];
    const store =
      soldier === null || self?.fate !== Fate.up ? null : counterInReach(this.#counters, doors, soldier.body.feet);
    if (soldier === null || self === undefined || store === null) {
      this.#isOpen = false;
      return { hud: null, purchase: null };
    }
    if (presses.use) {
      this.#isOpen = !this.#isOpen;
    }
    const { name, offers } = this.#counter(store, doors, soldier, self);
    const chosen = this.#isOpen && presses.number !== null ? presses.number - 1 : -1;
    return {
      hud: { name, offers: this.#isOpen ? offers : null },
      purchase: offers[chosen] === undefined ? null : { store, offer: chosen },
    };
  }

  #counter(
    store: number,
    doors: readonly number[],
    soldier: Soldier,
    self: Survivor,
  ): { name: string; offers: readonly HudOffer[] } {
    const site = this.#counters.stores[store];
    if (site === undefined) {
      const door = store - this.#counters.stores.length;
      const missing = doors[door] ?? 0;
      const offers = doorOffers(missing).map((price) => {
        return { ...describedShare(price, missing), price, isUseful: true, isAffordable: self.points >= price };
      });
      return { name: doorSign(this.#counters.doors[door]?.name ?? "", missing), offers };
    }
    const customer = { soldier, tuning: self.tuning, saltsBought: self.saltsBought };
    const { thrown } = gearOf(soldier.arms.outfit);
    const offers = OFFERS[site.kind].map((offer) => {
      const price = priceOf(offer, customer);
      return {
        ...describedOffer(offer, thrown, self.tuning),
        price,
        isUseful: isUseful(offer, customer),
        isAffordable: self.points >= price,
      };
    });
    return { name: STORE_NAMES[site.kind], offers };
  }
}
