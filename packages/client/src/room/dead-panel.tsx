import type { JSX } from "preact";

import { Icon } from "../icons/icon.tsx";
import type { Outline } from "../icons/outline.ts";
import { AMMO_BOX, ARMS, SANDBAGS, SKULL } from "../icons/pixel-icons.ts";

type Step = { name: string; text: string; icon: Outline };

/** What people do about them, one thing after another. */
const STEPS: readonly Step[] = [
  { name: "Build", text: "Parts lie around. What you build holds them up", icon: SANDBAGS },
  { name: "Hold", text: "Three rushes, from a new side each time", icon: ARMS },
  { name: "Move on", text: "Vote for the next place, and take a find along", icon: AMMO_BOX },
];
/** In the place of the other side, whoever everybody is up against. */
export function DeadPanel(): JSX.Element {
  return (
    <section class="team dead-side" aria-label="The dead">
      <header>
        <h2>
          <Icon outline={SKULL} name="" /> The dead
        </h2>
      </header>
      <ol>
        {STEPS.map(({ name, text, icon }) => (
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
