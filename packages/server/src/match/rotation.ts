import { MapId } from "@rookmarch/shared/maps/game-map";
import { Hour } from "@rookmarch/shared/maps/hour";
import { BATTLE_MAP_IDS, NIGHT_MAP_IDS } from "@rookmarch/shared/maps/maps";
import type { RoomSettings } from "@rookmarch/shared/room-plan";
import { Mode } from "@rookmarch/shared/rules";

import type { Random } from "../bots/aim.ts";

/** One or more maps that take turns. */
export type Rotation = readonly [MapId, ...MapId[]];

/** The maps that take turns, in this order. Crossroads is too small for full teams. */
const TURNS = [
  MapId.stalingrad,
  MapId.elGuettar,
  MapId.berlin,
  MapId.mortain,
  MapId.prokhorovka,
  MapId.trieste,
] as const;

/** Those with walls and doors. At night a room stays where it began, which is any of them. */
const WALLED = [MapId.vauclairMill, MapId.hollenfels, MapId.saltgrave] as const;

/** One or more times of day that take turns. */
export type Hours = readonly [Hour, ...Hour[]];

/** Their number has no divisor in common with that of the maps, so that each map comes by day and by night. */
const HOURS_IN_TURNS = [Hour.day, Hour.night, Hour.day, Hour.night, Hour.day] as const;

/** The settings of a room after a change. Nights have maps of their own, so a map does not outlast a change to one or from one. */
export function changedSettings(before: RoomSettings, change: Partial<RoomSettings>): RoomSettings {
  const after = { ...before, ...change };
  const isOtherKind = (before.mode === Mode.night) !== (after.mode === Mode.night);
  const map = isOtherKind && change.map === undefined ? null : after.map;
  return { ...after, map: map !== null && mapIdsFor(after.mode).includes(map) ? map : null };
}

function mapIdsFor(mode: Mode): readonly MapId[] {
  return mode === Mode.night ? NIGHT_MAP_IDS : BATTLE_MAP_IDS;
}

/** The maps of a room: the one that was asked for again and again, else all in turns from any of them on. */
export function mapsFor({ mode, map }: Pick<RoomSettings, "mode" | "map">, random: Random): Rotation {
  if (map !== null && mapIdsFor(mode).includes(map)) {
    return [map];
  }
  return inTurns<MapId>(mode === Mode.night ? WALLED : TURNS, random);
}

/** The times of day of a room, in the same way. The dead have a night of their own. */
export function hoursFor({ mode, hour }: Pick<RoomSettings, "mode" | "hour">, random: Random): Hours {
  if (mode === Mode.night) {
    return [Hour.night];
  }
  return hour === null ? inTurns(HOURS_IN_TURNS, random) : [hour];
}

/** All of them, from any of them on. */
function inTurns<Kind>(all: readonly [Kind, ...Kind[]], random: Random): readonly [Kind, ...Kind[]] {
  const first = Math.floor(random() * all.length);
  return [all[first] ?? all[0], ...all.slice(first + 1), ...all.slice(0, first)];
}
