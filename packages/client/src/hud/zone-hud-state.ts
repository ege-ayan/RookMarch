import type { Position } from "@rookmarch/shared/movement/collision";
import type { StrongholdKind } from "@rookmarch/shared/strongholds";
import type { Team } from "@rookmarch/shared/team";
import { isInZone } from "@rookmarch/shared/zones";

import { Holder, holderFor } from "../scene/zones/holder.ts";
import type { ShownZone } from "../scene/zones/zones-view.ts";
import { STRONGHOLDS } from "./stronghold-looks.ts";

/** A zone or a stronghold as the player reads of it. */
export type HudZone = {
  name: string;
  /** Null for a zone. */
  kind: StrongholdKind | null;
  holder: Holder;
  /** Whose flag is on the pole, and how far up in percent. */
  flag: Holder;
  raised: number;
  isContested: boolean;
};

/** What happens where the player stands. `effect` is what it is good for, null when that goes without saying. */
export type HudPlace = { name: string; text: string; effect: string | null };

/** All of them, and that of the player. */
export type HudZones = { zones: readonly HudZone[]; here: HudPlace | null };

/** Steps in which a flag is shown to rise. */
const STEP = 5;

/** `feet` are null for someone who counts in no zone. */
export function hudZones(
  shown: readonly ShownZone[],
  { team, feet }: { team: Team; feet: Position | null },
): HudZones | null {
  if (shown.length === 0) {
    return null;
  }
  const zones = shown.map(({ name, kind, holder, flag, raised, isContested }) => {
    const percent = Math.round((raised * 100) / STEP) * STEP;
    return { name, kind, holder, flag: holderFor(team, flag), raised: percent, isContested };
  });
  const here = feet === null ? undefined : zones[shown.findIndex(({ place }) => isInZone(place, feet))];
  return { zones, here: here === undefined ? null : hudPlace(here) };
}

function hudPlace(zone: HudZone): HudPlace {
  const { name, kind } = zone;
  return { name, text: whatHappensIn(zone), effect: kind === null ? null : STRONGHOLDS[kind].effect };
}

function whatHappensIn({ holder, flag, raised, isContested }: HudZone): string {
  if (isContested) {
    return "Contested";
  }
  if (flag === Holder.enemies) {
    return "Taking down their flag";
  }
  return holder === Holder.friends && raised === 100 ? "In our hands" : "Raising our flag";
}
