import { z } from "zod";

import { Team } from "../team.ts";
import { type LoadoutSet, PRESETS, STORES, Trade } from "./loadouts.ts";

/** One of the places in which somebody keeps what they like to take into a match. */
export type LoadoutSlot = { name: string; loadouts: LoadoutSet };

export const SLOT_COUNT = 5;
export const MAX_SLOT_NAME_LENGTH = 18;

/** Falls back to what everybody has for whatever a country does not hand out, or no longer does. */
function loadoutOf(team: Team) {
  const { primary, secondary, blade, utility } = STORES[team];
  const usual = PRESETS[Trade.rifleman][team];
  return z
    .object({
      primary: z.literal(primary).catch(usual.primary),
      secondary: z.literal(secondary).catch(usual.secondary),
      blade: z.literal(blade).catch(usual.blade),
      utility: z.literal(utility).catch(usual.utility),
    })
    .catch(usual);
}

const slots = z
  .array(
    z.object({
      name: z.string().max(MAX_SLOT_NAME_LENGTH),
      loadouts: z.object({
        [Team.allies]: loadoutOf(Team.allies),
        [Team.axis]: loadoutOf(Team.axis),
        [Team.comintern]: loadoutOf(Team.comintern),
      }),
    }),
  )
  .length(SLOT_COUNT);

/** Reads slots that were kept as text. Null for anything else. */
export function parseSlots(text: string): readonly LoadoutSlot[] | null {
  try {
    return slots.safeParse(JSON.parse(text)).data ?? null;
  } catch {
    // Not even JSON.
    return null;
  }
}
