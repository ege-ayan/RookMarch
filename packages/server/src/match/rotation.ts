import { MapId } from "@rookmarch/shared/maps/game-map";
import { BATTLE_MAP_IDS, NIGHT_MAP, NIGHT_MAP_IDS } from "@rookmarch/shared/maps/maps";
import type { RoomSettings } from "@rookmarch/shared/room-plan";
import { Mode } from "@rookmarch/shared/rules";

import type { Random } from "../bots/aim.ts";

/** One or more maps that take turns. */
export type Rotation = readonly [MapId, ...MapId[]];

/** The maps that take turns, in this order. Crossroads is too small for full teams. */
const TURNS = [MapId.sainteAurore, MapId.redFoundry, MapId.kasrElWadi, MapId.eisbruck] as const;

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
  const isNight = mode === Mode.night;
  if (map !== null && mapIdsFor(mode).includes(map)) {
    return [map];
  }
  if (isNight) {
    return [NIGHT_MAP];
  }
  const first = Math.floor(random() * TURNS.length);
  return [TURNS[first] ?? TURNS[0], ...TURNS.slice(first + 1), ...TURNS.slice(0, first)];
}
