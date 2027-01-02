import type { JSX } from "preact";

import { Icon } from "../icons/icon.tsx";
import { BOMB } from "../icons/pixel-icons.ts";
import type { HudFootball } from "./hud-state.ts";

/** From so many percent on it may go off at the next knock. */
const WORN_OUT = 70;

/** How much the bomb has taken, or when the next one falls. */
export function FootballBar({ football: { strain, secondsToNext } }: { football: HudFootball }): JSX.Element {
  if (secondsToNext !== null) {
    return (
      <p class="football-bomb" role="status">
        Next bomb in {secondsToNext}
      </p>
    );
  }
  return (
    <p class={strain >= WORN_OUT ? "football-bomb worn-out" : "football-bomb"}>
      <Icon outline={BOMB} name="" />
      <meter min={0} max={100} value={strain} aria-label="Strain on the bomb" />
      <span>{strain >= WORN_OUT ? "About to go off" : "Strain"}</span>
    </p>
  );
}
