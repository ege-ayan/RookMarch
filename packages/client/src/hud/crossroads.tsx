import "./crossroads.css";

import type { JSX } from "preact";

import type { HudChoice } from "./stand-hud-state.ts";

/** Where people can go from a position that has held, each with its key, what waits there and who wants it. */
export function Crossroads({ choices }: { choices: readonly HudChoice[] }): JSX.Element {
  return (
    <ul class="crossroads" aria-label="Where to go">
      {choices.map((choice) => (
        <li key={choice.key} class={choice.isOwn ? "own" : ""}>
          <strong>
            <kbd>{choice.key}</kbd> {choice.name}
          </strong>
          {choice.road !== null && (
            <span>
              <span class="way" style={{ rotate: `${choice.road.turn}rad` }} /> {choice.road.metres} m
            </span>
          )}
          <span class={choice.isHarder ? "harder" : ""}>{choice.text}</span>
          {choice.boxes > 0 && <span class="boxes">+{choice.boxes} boxes of parts</span>}
          {choice.voters.length > 0 && <small>{choice.voters.join(", ")}</small>}
        </li>
      ))}
    </ul>
  );
}
