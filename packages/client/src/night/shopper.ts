import { heldWeapon, type Soldier } from "@rookmarch/shared/combat/soldier";
import type { NightPlan } from "@rookmarch/shared/maps/game-map";
import { Slot } from "@rookmarch/shared/movement/player";
import { type Counter, CounterType, counterAt, counterInReach } from "@rookmarch/shared/night/counters";
import { doorOffers } from "@rookmarch/shared/night/doors";
import { ENGINE_TRAITS, EngineStatus } from "@rookmarch/shared/night/engines";
import { Fate, type NightState, type Survivor } from "@rookmarch/shared/night/night-state";
import { isUseful, OFFERS, priceOf, type StoreKind } from "@rookmarch/shared/night/stores";
import type { Purchase } from "@rookmarch/shared/protocol/client-message";

import {
  describedOffer,
  describedShare,
  doorSign,
  ENGINE_EFFECTS,
  engineSign,
  STORE_NAMES,
} from "../hud/store-names.ts";

export type HudOffer = {
  name: string;
  effect: string | null;
  price: number;
  /** Whether it would do anything for them, and whether they have the points for it. */
  isUseful: boolean;
  isAffordable: boolean;
};

/**
 * A store, a closed door or an engine within reach. The offers are shown once somebody has turned to it.
 * What has only one thing to offer needs no turning to: a single key pays for it.
 */
export type HudStore = { name: string; offers: readonly HudOffer[] | null; deal: HudOffer | null };

/** Which keys were pressed since the last frame. */
export type Presses = { use: boolean; number: number | null };

type Shown = { hud: HudStore | null; purchase: Purchase | null };

type Counters = Pick<NightPlan, "stores" | "doors" | "engines">;
type Buyer = { soldier: Soldier; self: Survivor; night: NightState; secondsUntil: (tick: number) => number };
/** `isQuick` is for what has but one thing to offer. */
type Showcase = { name: string; offers: readonly HudOffer[]; isQuick: boolean };

/** Somebody in front of a store, a closed door or an engine: turns to it with a key and pays with the numbers. */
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
  visit(
    { soldier, night, selfId }: { soldier: Soldier | null; night: NightState | null; selfId: number },
    presses: Presses,
    secondsUntil: (tick: number) => number,
  ): Shown {
    const self = night?.survivors.find(({ playerId }) => playerId === selfId);
    const store =
      soldier === null || night === null || self?.fate !== Fate.up
        ? null
        : counterInReach(this.#counters, night, soldier.body.feet);
    const counter = store === null ? null : counterAt(this.#counters, store);
    if (soldier === null || night === null || self === undefined || store === null || counter === null) {
      this.#isOpen = false;
      return { hud: null, purchase: null };
    }
    const { name, offers, isQuick } = this.#showcase(counter, { soldier, self, night, secondsUntil });
    if (isQuick) {
      this.#isOpen = false;
      const [deal = null] = offers;
      return { hud: { name, offers: null, deal }, purchase: presses.use && deal !== null ? { store, offer: 0 } : null };
    }
    if (presses.use) {
      this.#isOpen = !this.#isOpen;
    }
    const chosen = this.#isOpen && presses.number !== null ? presses.number - 1 : -1;
    return {
      hud: { name, offers: this.#isOpen ? offers : null, deal: null },
      purchase: offers[chosen] === undefined ? null : { store, offer: chosen },
    };
  }

  #showcase(counter: Counter, buyer: Buyer): Showcase {
    switch (counter.type) {
      case CounterType.store:
        return storeShowcase(counter.kind, buyer);
      case CounterType.door:
        return this.#doorShowcase(counter.index, buyer);
      case CounterType.engine:
        return this.#engineShowcase(counter.index, buyer);
    }
  }

  #doorShowcase(door: number, { night, self }: Buyer): Showcase {
    const missing = night.doors[door] ?? 0;
    const offers = doorOffers(missing).map((price) => {
      return { ...describedShare(price, missing), price, isUseful: true, isAffordable: self.points >= price };
    });
    return { name: doorSign(this.#counters.doors[door]?.name ?? "", missing), offers, isQuick: false };
  }

  #engineShowcase(engine: number, { night, self, secondsUntil }: Buyer): Showcase {
    const site = this.#counters.engines[engine];
    const state = night.engines[engine];
    if (site === undefined || state === undefined) {
      return { name: "", offers: [], isQuick: true };
    }
    const { price } = ENGINE_TRAITS[site.kind];
    const { deed, effect } = ENGINE_EFFECTS[site.kind];
    const deal = { name: deed, effect, price, isUseful: true, isAffordable: self.points >= price };
    return {
      name: engineSign(site.name, state.status, state.until === 0 ? 0 : secondsUntil(state.until)),
      offers: state.status === EngineStatus.ready ? [deal] : [],
      isQuick: true,
    };
  }
}

/** How often the weapon in somebody's hands has been polished. */
export function polishInHand({ arms }: Soldier, { polish }: Survivor): number {
  switch (arms.slot) {
    case Slot.first:
      return polish.first;
    case Slot.second:
      return polish.second;
    case Slot.blade:
      return polish.blade;
  }
}

function storeShowcase(kind: StoreKind, { soldier, self }: Buyer): Showcase {
  const customer = { soldier, polish: polishInHand(soldier, self) };
  const { arms } = soldier;
  const belongings = { held: heldWeapon(arms), polish: customer.polish, thrown: arms.thrown };
  const offers = OFFERS[kind].map((offer) => {
    const price = priceOf(offer, customer);
    return {
      ...describedOffer(offer, belongings),
      price,
      isUseful: isUseful(offer, customer),
      isAffordable: self.points >= price,
    };
  });
  return { name: STORE_NAMES[kind], offers, isQuick: false };
}
