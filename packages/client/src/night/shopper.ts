import { gearOf } from "@rookmarch/shared/combat/kits";
import type { Soldier } from "@rookmarch/shared/combat/soldier";
import type { StoreSite } from "@rookmarch/shared/maps/game-map";
import { Fate, type Survivor } from "@rookmarch/shared/night/night-state";
import { isUseful, OFFERS, priceOf, storeInReach } from "@rookmarch/shared/night/stores";
import type { Purchase } from "@rookmarch/shared/protocol/client-message";

import { describedOffer, STORE_NAMES } from "../hud/store-names.ts";

export type HudOffer = {
  name: string;
  effect: string | null;
  price: number;
  /** Whether it would do anything for them, and whether they have the points for it. */
  isUseful: boolean;
  isAffordable: boolean;
};

/** A store within reach. The offers are shown once it is open. */
export type HudStore = { name: string; offers: readonly HudOffer[] | null };

/** Which keys were pressed since the last frame. */
export type Presses = { use: boolean; number: number | null };

type Shown = { hud: HudStore | null; purchase: Purchase | null };

/** Somebody in front of a store: opens it with a key and buys with the numbers. */
export class Shopper {
  readonly #stores: readonly StoreSite[];
  #isOpen = false;

  constructor(stores: readonly StoreSite[]) {
    this.#stores = stores;
  }

  get isOpen(): boolean {
    return this.#isOpen;
  }

  /** Goes on by a frame. `soldier` is null for someone who is not on foot. */
  visit(soldier: Soldier | null, self: Survivor | undefined, presses: Presses): Shown {
    const store = soldier === null || self?.fate !== Fate.up ? null : storeInReach(this.#stores, soldier.body.feet);
    const site = store === null ? undefined : this.#stores[store];
    if (soldier === null || self === undefined || store === null || site === undefined) {
      this.#isOpen = false;
      return { hud: null, purchase: null };
    }
    if (presses.use) {
      this.#isOpen = !this.#isOpen;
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
    const chosen = this.#isOpen && presses.number !== null ? presses.number - 1 : -1;
    return {
      hud: { name: STORE_NAMES[site.kind], offers: this.#isOpen ? offers : null },
      purchase: offers[chosen] === undefined ? null : { store, offer: chosen },
    };
  }
}
