import type { JSX } from "preact";

import { Holder } from "../scene/zones/holder.ts";
import type { HudZone, HudZones } from "./zone-hud-state.ts";

const CLASSES: Readonly<Record<Holder, string>> = {
  [Holder.nobody]: "free",
  [Holder.friends]: "ours",
  [Holder.enemies]: "theirs",
};
const NAMES: Readonly<Record<Holder, string>> = {
  [Holder.nobody]: "nobody's",
  [Holder.friends]: "ours",
  [Holder.enemies]: "theirs",
};

/** Who holds which zone, and what happens in that of the player. */
export function ZoneBar({ zones: { zones, here } }: { zones: HudZones }): JSX.Element {
  return (
    <>
      <ul class="zones" aria-label="Zones">
        {zones.map((zone) => (
          <Zone key={zone.letter} zone={zone} />
        ))}
      </ul>
      {here !== null && (
        <p class="zone-here">
          <strong>{here.letter}</strong> {here.text}
        </p>
      )}
    </>
  );
}

function Zone({ zone: { letter, holder, flag, raised, isContested } }: { zone: HudZone }): JSX.Element {
  return (
    <li
      class={isContested ? `${CLASSES[holder]} contested` : CLASSES[holder]}
      aria-label={`${letter}, ${NAMES[holder]}`}
    >
      {letter}
      <i class={CLASSES[flag]} style={{ width: `${raised}%` }} />
    </li>
  );
}
