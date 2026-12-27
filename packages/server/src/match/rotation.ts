import { MapId } from "@rookmarch/shared/maps/game-map";
import { BATTLE_MAP_IDS, mapOf } from "@rookmarch/shared/maps/maps";

import type { Random } from "../bots/aim.ts";

/** The maps that take turns, in this order. Crossroads is too small for full teams. */
const TURNS = [MapId.sainteAurore, MapId.redFoundry, MapId.kasrElWadi] as const;

/** Where the dead get up again, unless somebody asks for another place. */
const NIGHT_MAPS = [MapId.vauclairMill] as const;

/** The maps of a room at night. */
export function nightMapsFor(wanted: MapId | null): readonly MapId[] {
  return wanted !== null && mapOf(wanted).night !== null ? [wanted] : NIGHT_MAPS;
}

/** The maps of a room: the one that was asked for again and again, else all in turns from any of them on. */
export function mapsFor(wanted: MapId | null, random: Random): readonly MapId[] {
  if (wanted !== null && BATTLE_MAP_IDS.includes(wanted)) {
    return [wanted];
  }
  const first = Math.floor(random() * TURNS.length);
  return [...TURNS.slice(first), ...TURNS.slice(0, first)];
}
