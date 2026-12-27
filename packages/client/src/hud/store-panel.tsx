import type { JSX } from "preact";

import type { HudOffer, HudStore } from "../night/shopper.ts";

/** A store that somebody stands in front of, with all that it has once it is open. */
export function StorePanel({ store: { name, offers } }: { store: HudStore }): JSX.Element {
  if (offers === null) {
    return (
      <p class="hint">
        <span>
          <kbd>E</kbd> {name}
        </span>
      </p>
    );
  }
  return (
    <section class="store" aria-label={name}>
      <h2>{name}</h2>
      <ol>
        {offers.map((offer, index) => (
          <OfferLine key={offer.name} offer={offer} number={index + 1} />
        ))}
      </ol>
      <p>
        <kbd>E</kbd> Close
      </p>
    </section>
  );
}

function OfferLine({ offer, number }: { offer: HudOffer; number: number }): JSX.Element {
  const { name, effect, price } = offer;
  return (
    <li class={classOf(offer)}>
      <kbd>{number}</kbd>
      <span class="name">
        {name}
        {effect !== null && <small>{effect}</small>}
      </span>
      <span class="price">{offer.isUseful ? price : "Have it"}</span>
    </li>
  );
}

function classOf({ isUseful, isAffordable }: HudOffer): string {
  if (!isUseful) {
    return "useless";
  }
  return isAffordable ? "" : "dear";
}
