import type { FlatPlace, GameMap } from "./maps/game-map.ts";
import type { Team } from "./team.ts";
import { holderOf, type ZoneState } from "./zones.ts";

/**
 * Where somebody comes in: at their base, or, from 1 on, at a zone and then at a stronghold, as the map lists them, and
 * last at the front.
 */
export const BASE_POINT = 0;

/** A flag that is lower than this is being taken down. */
const SAFE_FLAG = 0.95;

/** So far before the zone that a team is to take next lies its front, in metres. Nearer to the base it is no help. */
const FRONT_METRES = { toZone: 70, fromBase: 40 } as const;

/** How it stands with all flags of a match. One that is not about zones has none of these. */
export type Flags = { zones: readonly ZoneState[]; strongholds: readonly ZoneState[] };

/** Whether a team may come in where this flag is: only while it is theirs and nobody is after it. */
export function isOpenTo(team: Team, zone: ZoneState): boolean {
  return holderOf(zone) === team && !zone.isContested && zone.raised >= SAFE_FLAG;
}

/** The middle of the first places where a team starts. */
export function baseOf({ sides }: GameMap, team: Team): FlatPlace {
  const places = sides.find((side) => side.team === team)?.spawns[0]?.places ?? [];
  const mean = (axis: 0 | 1): number =>
    places.reduce((sum, place) => sum + place[axis], 0) / Math.max(1, places.length);
  return [mean(0), mean(1)];
}

export function frontPoint({ zones, strongholds }: GameMap): number {
  return BASE_POINT + 1 + zones.length + strongholds.length;
}

/** Where the front of a team is, and the zone that it lies before. */
export type Front = { at: FlatPlace; zone: FlatPlace };

/**
 * Before the nearest zone that is not theirs, on the way from their base. Null for a team that holds more zones than the
 * other, so that it helps whoever is behind, and for one that has such a zone at its door.
 */
export function frontOf(map: GameMap, { zones }: Pick<Flags, "zones">, team: Team): Front | null {
  const holders = zones.map(holderOf);
  const own = holders.filter((holder) => holder === team).length;
  const others = holders.filter((holder) => holder !== null && holder !== team).length;
  const [x, z] = baseOf(map, team);
  const [next] = map.zones
    .filter((_, index) => index < zones.length && holders[index] !== team)
    .map((zone) => ({ zone, metres: Math.hypot(zone[0] - x, zone[1] - z) }))
    .toSorted((one, other) => one.metres - other.metres);
  if (next === undefined || own > others || next.metres < FRONT_METRES.toZone + FRONT_METRES.fromBase) {
    return null;
  }
  const share = 1 - FRONT_METRES.toZone / next.metres;
  return { at: [x + (next.zone[0] - x) * share, z + (next.zone[1] - z) * share], zone: next.zone };
}

/** The numbers of all points where a team may come in now, its base first. */
export function openPoints(map: GameMap, flags: Flags, team: Team): number[] {
  const { zones, strongholds } = flags;
  const first = BASE_POINT + 1;
  return [
    BASE_POINT,
    ...zones.flatMap((zone, index) => (isOpenTo(team, zone) ? [first + index] : [])),
    ...strongholds.flatMap((zone, index) => (isOpenTo(team, zone) ? [first + map.zones.length + index] : [])),
    ...(frontOf(map, flags, team) === null ? [] : [frontPoint(map)]),
  ];
}

/** The flag of a point, null for the base, for the front and for what is none. */
export function flagOfPoint(map: GameMap, point: number): FlatPlace | null {
  const index = point - BASE_POINT - 1;
  return map.zones[index] ?? map.strongholds[index - map.zones.length]?.at ?? null;
}
