import { BOON_NAMES, TWIST_NAMES } from "@rookmarch/client/hud/night-words";
import { describedOffer, ENGINE_EFFECTS, STORE_NAMES } from "@rookmarch/client/hud/store-names";
import type { DoorSite, EngineSite } from "@rookmarch/shared/maps/game-map";
import { BOON_TICKS, BOONS } from "@rookmarch/shared/night/boons";
import { ENGINE_TRAITS, EngineKind } from "@rookmarch/shared/night/engines";
import {
  MOST_TUNING,
  OFFERS,
  type Offer,
  OfferKind,
  priceOf,
  STORE_KINDS,
  type StoreKind,
} from "@rookmarch/shared/night/stores";
import { DAWN_WAVE, Twist, twistOf } from "@rookmarch/shared/night/waves";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import { type Html, html } from "./html.ts";
import { NIGHT_ARMS } from "./night-arms.ts";
import { link } from "./pieces.ts";

/** All that points can buy at night, and all that nobody has to pay for, as lists. */

/** What each engine is called when it is not a certain one on a map. */
const ENGINE_KINDS: Readonly<Record<EngineKind, string>> = {
  [EngineKind.generator]: "Generator",
  [EngineKind.fence]: "Electric wires",
  [EngineKind.saw]: "Floor saws",
  [EngineKind.burner]: "Gas burner",
  [EngineKind.bell]: "Bell",
  [EngineKind.well]: "Well",
  [EngineKind.gunner]: "Clockwork gunner",
  [EngineKind.organ]: "Fairground organ",
  [EngineKind.cannon]: "Old cannon",
  [EngineKind.cart]: "Cart",
};

export function priceLine(name: Html | string, price: number, effect: string | null): Html {
  return html`<li><strong>${name}</strong><span class="price">${price}</span>${
    effect === null ? null : html`<small>${effect}</small>`
  }</li>`;
}

/** What every store has, one after the other. */
export function storeLists(): readonly Html[] {
  return STORE_KINDS.map(storeList);
}

function storeList(kind: StoreKind): Html {
  const tunings = Array.from({ length: MOST_TUNING }, (_, tuning) => tuning);
  const lines = OFFERS[kind].flatMap((offer) =>
    offer.kind === OfferKind.tuning ? tunings.map((tuning) => offerLine(offer, tuning)) : [offerLine(offer, 0)],
  );
  return html`<section><h3>${STORE_NAMES[kind]}</h3><ul>${lines}</ul></section>`;
}

function offerLine(offer: Offer, tuning: number): Html {
  const { name, effect } = describedOffer(offer, null, tuning);
  const sold = NIGHT_ARMS.find((entry) => entry.name === name);
  return priceLine(
    sold === undefined ? name : link("weapons", sold),
    priceOf(offer, { tuning, saltsBought: 0 }),
    effect,
  );
}

export function doorList(name: Html | string, doors: readonly DoorSite[]): Html {
  return html`<section><h3>${name}</h3><ul>${doors.map((door) => priceLine(door.name, door.price, null))}</ul></section>`;
}

/** Every kind of machine, with what it costs and whether it needs power. */
export function engineList(): Html {
  return html`<ul class="wares">${Object.values(EngineKind).map((kind) => {
    const { price, needsPower } = ENGINE_TRAITS[kind];
    const effect = `${ENGINE_EFFECTS[kind].effect}${needsPower ? ". Needs power" : ""}`;
    return priceLine(ENGINE_KINDS[kind], price, effect);
  })}</ul>`;
}

/** The machines that stand on a map, by their own names. */
export function enginesThere(engines: readonly EngineSite[]): Html {
  return html`<ul class="wares">${engines.map(({ kind, name }) => {
    return priceLine(name, ENGINE_TRAITS[kind].price, ENGINE_EFFECTS[kind].effect);
  })}</ul>`;
}

/** What the dead let fall. */
export function boonList(): Html {
  return html`<ul class="wares">${BOONS.map((boon) => {
    const { name, effect } = BOON_NAMES[boon];
    const seconds = BOON_TICKS[boon] / TICKS_PER_SECOND;
    return html`<li><strong>${name}</strong><span class="price">${seconds === 0 ? "At once" : `${seconds} s`}</span><small>${effect}</small></li>`;
  })}</ul>`;
}

/** The waves that are unlike all others, with the first of each. */
export function twistList(): Html {
  const waves = Array.from({ length: DAWN_WAVE }, (_, index) => index + 1);
  return html`<ul class="wares">${Object.values(Twist).map((twist) => {
    const words = TWIST_NAMES[twist];
    const first = waves.find((wave) => twistOf(wave) === twist);
    return words === null || first === undefined
      ? null
      : html`<li><strong>${words.name}</strong><span class="price">From wave ${first}</span><small>${words.effect}</small></li>`;
  })}</ul>`;
}
