import "./crossroads.css";

import type { JSX } from "preact";

import type { HudFind } from "./stand-hud-state.ts";

/** What the player can choose from before they say where to go, each with its key. */
export function FindsOffered({ offer }: { offer: readonly HudFind[] }): JSX.Element {
  return (
    <ul class="crossroads" aria-label="Take one of these">
      {offer.map(({ key, name, effect }) => (
        <li key={key}>
          <strong>
            <kbd>{key}</kbd> {name}
          </strong>
          <span>{effect}</span>
        </li>
      ))}
    </ul>
  );
}
