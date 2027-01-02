import { MapId } from "@rookmarch/shared/maps/game-map";
import { Hour } from "@rookmarch/shared/maps/hour";
import type { RoomSettings } from "@rookmarch/shared/room-plan";

import type { Random } from "../bots/aim.ts";

/** One or more maps that take turns. */
export type Rotation = readonly [MapId, ...MapId[]];

/** The maps that take turns, in this order. */
const TURNS = [
  MapId.stalingrad,
  MapId.elGuettar,
  MapId.berlin,
  MapId.mortain,
  MapId.prokhorovka,
  MapId.trieste,
] as const;

/** One or more times of day that take turns. */
export type Hours = readonly [Hour, ...Hour[]];

/** Their number has no divisor in common with that of the maps, so that each map comes by day and by night. */
const HOURS_IN_TURNS = [Hour.day, Hour.night, Hour.day, Hour.night, Hour.day] as const;

/** The maps of a room: the one that was asked for again and again, else all in turns from any of them on. */
export function mapsFor({ map }: Pick<RoomSettings, "map">, random: Random): Rotation {
  return map === null ? inTurns<MapId>(TURNS, random) : [map];
}

/** The times of day of a room, in the same way. */
export function hoursFor({ hour }: Pick<RoomSettings, "hour">, random: Random): Hours {
  return hour === null ? inTurns(HOURS_IN_TURNS, random) : [hour];
}

/** All of them, from any of them on. */
function inTurns<Kind>(all: readonly [Kind, ...Kind[]], random: Random): readonly [Kind, ...Kind[]] {
  const first = Math.floor(random() * all.length);
  return [all[first] ?? all[0], ...all.slice(first + 1), ...all.slice(0, first)];
}
