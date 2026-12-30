import type { FlatPlace, GameMap } from "./maps/game-map.ts";
import type { Team } from "./team.ts";
import { holderOf, type ZoneState } from "./zones.ts";

/** Where somebody comes in: at their base, or, from 1 on, at a zone and then at a stronghold, as the map lists them. */
export const BASE_POINT = 0;

/** A flag that is lower than this is being taken down. */
const SAFE_FLAG = 0.95;

/** How it stands with all flags of a match. One that is not about zones has none of these. */
export type Flags = { zones: readonly ZoneState[]; strongholds: readonly ZoneState[] };

/** Whether a team may come in where this flag is: only while it is theirs and nobody is after it. */
export function isOpenTo(team: Team, zone: ZoneState): boolean {
  return holderOf(zone) === team && !zone.isContested && zone.raised >= SAFE_FLAG;
}

/** The numbers of all points where a team may come in now, its base first. */
export function openPoints(map: GameMap, { zones, strongholds }: Flags, team: Team): number[] {
  const first = BASE_POINT + 1;
  return [
    BASE_POINT,
    ...zones.flatMap((zone, index) => (isOpenTo(team, zone) ? [first + index] : [])),
    ...strongholds.flatMap((zone, index) => (isOpenTo(team, zone) ? [first + map.zones.length + index] : [])),
  ];
}

/** What a point lies around, null for the base and for what is none. */
export function middleOfPoint(map: GameMap, point: number): FlatPlace | null {
  const index = point - BASE_POINT - 1;
  return map.zones[index] ?? map.strongholds[index - map.zones.length]?.at ?? null;
}
