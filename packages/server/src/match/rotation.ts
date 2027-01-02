import { STAND_MAP_IDS } from "@rookmarch/shared/last-stand/positions";
import { MapId } from "@rookmarch/shared/maps/game-map";
import { Hour } from "@rookmarch/shared/maps/hour";
import { BATTLE_MAP_IDS, NIGHT_MAP_IDS } from "@rookmarch/shared/maps/maps";
import type { RoomSettings } from "@rookmarch/shared/room-plan";
import { isAgainstTheDead, Mode } from "@rookmarch/shared/rules";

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

/** Where the dead get up, in each of the modes that are about them. */
const NIGHTS = [MapId.hotelMorgenruh] as const;
const STANDS = [MapId.mortain] as const;

/** One or more times of day that take turns. */
export type Hours = readonly [Hour, ...Hour[]];

/** Their number has no divisor in common with that of the maps, so that each map comes by day and by night. */
const HOURS_IN_TURNS = [Hour.day, Hour.night, Hour.day, Hour.night, Hour.day] as const;

/** The settings of a room after a change. Not every map is for every mode, so one may not outlast a change. */
export function changedSettings(before: RoomSettings, change: Partial<RoomSettings>): RoomSettings {
  const after = { ...before, ...change };
  const isOtherKind = mapIdsFor(before.mode) !== mapIdsFor(after.mode);
  const map = isOtherKind && change.map === undefined ? null : after.map;
  return { ...after, map: map !== null && mapIdsFor(after.mode).includes(map) ? map : null };
}

function mapIdsFor(mode: Mode): readonly MapId[] {
  switch (mode) {
    case Mode.zones:
    case Mode.battle:
      return BATTLE_MAP_IDS;
    case Mode.night:
      return NIGHT_MAP_IDS;
    case Mode.lastStand:
      return STAND_MAP_IDS;
  }
}

/** The maps of a room: the one that was asked for again and again, else all in turns from any of them on. */
export function mapsFor({ mode, map }: Pick<RoomSettings, "mode" | "map">, random: Random): Rotation {
  if (map !== null && mapIdsFor(mode).includes(map)) {
    return [map];
  }
  return inTurns<MapId>(turnsOf(mode), random);
}

function turnsOf(mode: Mode): Rotation {
  switch (mode) {
    case Mode.zones:
    case Mode.battle:
      return TURNS;
    case Mode.night:
      return NIGHTS;
    case Mode.lastStand:
      return STANDS;
  }
}

/** The times of day of a room, in the same way. The dead only come by night. */
export function hoursFor({ mode, hour }: Pick<RoomSettings, "mode" | "hour">, random: Random): Hours {
  if (isAgainstTheDead(mode)) {
    return [Hour.night];
  }
  return hour === null ? inTurns(HOURS_IN_TURNS, random) : [hour];
}

/** All of them, from any of them on. */
function inTurns<Kind>(all: readonly [Kind, ...Kind[]], random: Random): readonly [Kind, ...Kind[]] {
  const first = Math.floor(random() * all.length);
  return [all[first] ?? all[0], ...all.slice(first + 1), ...all.slice(0, first)];
}
