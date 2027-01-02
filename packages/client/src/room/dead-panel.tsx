import { Mode } from "@rookmarch/shared/rules";
import type { JSX } from "preact";

import { Icon } from "../icons/icon.tsx";
import type { Outline } from "../icons/outline.ts";
import { AMMO_BOX, ARMS, SANDBAGS, SKULL, SPANNER } from "../icons/pixel-icons.ts";

type Step = { name: string; text: string; icon: Outline };

/** What people do about them, one thing after another. */
const STAND_STEPS: readonly Step[] = [
  { name: "Build", text: "Parts lie around. What you build holds them up", icon: SANDBAGS },
  { name: "Hold", text: "Three rushes, from a new side each time", icon: ARMS },
  { name: "Move on", text: "Vote for the next place, and take a find along", icon: AMMO_BOX },
];
const NIGHT_STEPS: readonly Step[] = [
  { name: "Hold out", text: "Every wave is larger than the one before", icon: ARMS },
  { name: "Get armed", text: "Whatever is louder has to be bought, found or built", icon: SPANNER },
];

/** In the place of the other side, whoever everybody is up against. */
export function DeadPanel({ mode }: { mode: Mode }): JSX.Element {
  return (
    <section class="team dead-side" aria-label="The dead">
      <header>
        <h2>
          <Icon outline={SKULL} name="" /> The dead
        </h2>
      </header>
      <ol>
        {(mode === Mode.night ? NIGHT_STEPS : STAND_STEPS).map(({ name, text, icon }) => (
          <li key={name}>
            <Icon outline={icon} name="" />
            <strong>{name}</strong>
            <small>{text}</small>
          </li>
        ))}
      </ol>
      <p>The more of you, the more of them</p>
    </section>
  );
}
