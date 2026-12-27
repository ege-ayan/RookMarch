import type { Position } from "@rookmarch/shared/movement/collision";
import type { Team } from "@rookmarch/shared/team";
import { holderOf, isInZone, ZONE_LETTERS, type ZoneState } from "@rookmarch/shared/zones";

import { Holder, holderFor } from "../scene/zones/holder.ts";

/** A zone as the player reads of it. */
export type HudZone = {
  letter: string;
  holder: Holder;
  /** Whose flag is on the pole, and how far up in percent. */
  flag: Holder;
  raised: number;
  isContested: boolean;
};

/** The zones, and what happens where the player stands. */
export type HudZones = { zones: readonly HudZone[]; here: { letter: string; text: string } | null };

/** Steps in which a flag is shown to rise. */
const STEP = 5;

/** `feet` are null for someone who counts in no zone. */
export function hudZones(
  states: readonly ZoneState[],
  { team, middles, feet }: { team: Team; middles: readonly Position[]; feet: Position | null },
): HudZones | null {
  if (states.length === 0) {
    return null;
  }
  const zones = states.map((state, index) => ({
    letter: ZONE_LETTERS[index] ?? "",
    holder: holderFor(team, holderOf(state)),
    flag: holderFor(team, state.flag),
    raised: Math.round((state.raised * 100) / STEP) * STEP,
    isContested: state.isContested,
  }));
  const here = feet === null ? undefined : zones.find((_, index) => isInZone(middles[index] ?? [0, 0, 0], feet));
  return { zones, here: here === undefined ? null : { letter: here.letter, text: whatHappensIn(here) } };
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
