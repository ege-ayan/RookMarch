import type { JSX } from "preact";

import { Action } from "../controls/key-bindings.ts";
import { useKeyNames } from "../controls/key-names.ts";
import type { HudOffer, HudStore } from "../night/shopper.ts";
import { Prompt } from "./prompt.tsx";

/** A store that somebody stands in front of, with all that it has once it is open. */
export function StorePanel({ store: { name, offers, deal } }: { store: HudStore }): JSX.Element {
  const key = useKeyNames();
  if (deal !== null) {
    return <DealHint name={name} deal={deal} />;
  }
  if (offers === null) {
    return <Prompt prompt={{ before: "", name, after: "" }} />;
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
        <kbd>{key(Action.use)}</kbd> Close
      </p>
    </section>
  );
}

/** What a single key pays for. */
function DealHint({ name, deal }: { name: string; deal: HudOffer }): JSX.Element {
  return (
    <Prompt prompt={{ before: `${name}:`, name: deal.name, after: "for" }}>
      <span class={`price ${classOf(deal)}`}>{deal.price}</span>
      {deal.effect !== null && <small>{deal.effect}</small>}
    </Prompt>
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
