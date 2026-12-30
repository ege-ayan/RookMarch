import type { Team } from "./team.ts";
import { holderOf, type ZoneState } from "./zones.ts";

/** Places far from the fighting that help everybody in the team that holds them. */
export const StrongholdKind = { hospital: 0, armoury: 1, armsDealer: 2, radioMast: 3 } as const;
export type StrongholdKind = (typeof StrongholdKind)[keyof typeof StrongholdKind];

/** What a hospital adds to everybody's health, and how much an armoury puts on them. */
export const BANDAGED_HEALTH = 20;
export const PLATES = 50;

/** What those who help to take one get for themselves. */
export const STRONGHOLD_POINTS = 4;

/** Which of them a team holds. `states` are in the order of `kinds`. */
export function heldBy(
  team: Team,
  kinds: readonly StrongholdKind[],
  states: readonly ZoneState[],
): ReadonlySet<StrongholdKind> {
  return new Set(
    kinds.filter((_, index) => {
      const state = states[index];
      return state !== undefined && holderOf(state) === team;
    }),
  );
}
