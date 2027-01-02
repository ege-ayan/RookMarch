import type { JSX } from "preact";

import { Icon } from "../icons/icon.tsx";
import { Holder } from "../scene/zones/holder.ts";
import { STRONGHOLDS } from "./stronghold-looks.ts";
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

/** Who holds which zone and which stronghold, and what happens where the player is. */
export function ZoneBar({ zones: { zones, here } }: { zones: HudZones }): JSX.Element {
  return (
    <>
      <ul class="zones" aria-label="Zones and strongholds">
        {zones.map((zone) => (
          <Zone key={zone.name} zone={zone} />
        ))}
      </ul>
      {here !== null && (
        <p class="zone-here">
          <strong>{here.name}</strong> {here.text}
          {here.effect !== null && <small>{here.effect}</small>}
        </p>
      )}
    </>
  );
}

function Zone({ zone }: { zone: HudZone }): JSX.Element {
  return (
    <li aria-label={`${zone.name}, ${NAMES[zone.holder]}`}>
      <ZoneSign zone={zone} />
    </li>
  );
}

/** Its letter or its icon in the colour of whoever holds it, and below that how far up the flag is. */
export function ZoneSign({ zone: { name, kind, holder, flag, raised, isContested } }: { zone: HudZone }): JSX.Element {
  const classes = [
    "zone-sign",
    CLASSES[holder],
    ...(isContested ? ["contested"] : []),
    ...(kind === null ? [] : ["stronghold"]),
  ];
  return (
    <span class={classes.join(" ")}>
      {kind === null ? name : <Icon outline={STRONGHOLDS[kind].icon} name="" />}
      <i class={CLASSES[flag]} style={{ width: `${raised}%` }} />
    </span>
  );
}
