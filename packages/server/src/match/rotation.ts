import { STAND_MAP_IDS } from "@rookmarch/shared/last-stand/positions";
import { MapId } from "@rookmarch/shared/maps/game-map";
import { Hour } from "@rookmarch/shared/maps/hour";
import { BATTLE_MAP_IDS, FOOTBALL_MAP_IDS } from "@rookmarch/shared/maps/maps";
import { type RoomSettings, usualLengthOf, winningPointsIn } from "@rookmarch/shared/room-plan";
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

/** Where the dead get up. */
const STANDS = [MapId.mortain] as const;

/** One or more times of day that take turns. */
export type Hours = readonly [Hour, ...Hour[]];

/** Their number has no divisor in common with that of the maps, so that each map comes by day and by night. */
const HOURS_IN_TURNS = [Hour.day, Hour.night, Hour.day, Hour.night, Hour.day] as const;

/**
 * The settings of a room after a change. Football and the dead have maps of their own, so a map does not outlast a
 * change to one of them or from one. Nor does the length of a match where points are something else.
 */
export function changedSettings(before: RoomSettings, change: Partial<RoomSettings>): RoomSettings {
  const { mode } = { ...before, ...change };
  const isOtherGame = (before.mode === Mode.football) !== (mode === Mode.football);
  const after = { ...before, ...(isOtherGame ? usualLengthOf(mode) : {}), ...change };
  const maps = mapIdsFor(mode);
  const map = maps !== mapIdsFor(before.mode) && change.map === undefined ? null : after.map;
  return {
    ...after,
    map: map !== null && maps.includes(map) ? map : null,
    pointsToWin: winningPointsIn(mode).includes(after.pointsToWin)
      ? after.pointsToWin
      : usualLengthOf(mode).pointsToWin,
  };
}

function mapIdsFor(mode: Mode): readonly MapId[] {
  switch (mode) {
    case Mode.battle:
    case Mode.zones:
      return BATTLE_MAP_IDS;
    case Mode.football:
      return FOOTBALL_MAP_IDS;
    case Mode.lastStand:
      return STAND_MAP_IDS;
  }
}

/** Those that take turns where nobody has asked for one. */
function turnsIn(mode: Mode): Rotation {
  switch (mode) {
    case Mode.battle:
    case Mode.zones:
      return TURNS;
    case Mode.football:
      return FOOTBALL_MAP_IDS;
    case Mode.lastStand:
      return STANDS;
  }
}

/** The maps of a room: the one that was asked for again and again, else all in turns from any of them on. */
export function mapsFor({ mode, map }: Pick<RoomSettings, "mode" | "map">, random: Random): Rotation {
  if (map !== null && mapIdsFor(mode).includes(map)) {
    return [map];
  }
  return inTurns<MapId>(turnsIn(mode), random);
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
