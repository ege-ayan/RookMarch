import { MapId } from "@rookmarch/shared/maps/game-map";

import type { Random } from "../bots/aim.ts";

/** The maps that take turns, in this order. Crossroads is too small for full teams. */
const TURNS = [MapId.sainteAurore, MapId.redFoundry, MapId.kasrElWadi, MapId.eisbruck] as const;

/** Where the dead get up again. */
export const NIGHT_MAPS = [MapId.crossroads] as const;

/** The maps of a room: the one that was asked for again and again, else all in turns from any of them on. */
export function mapsFor(wanted: MapId | null, random: Random): readonly MapId[] {
  if (wanted !== null) {
    return [wanted];
  }
  const first = Math.floor(random() * TURNS.length);
  return [...TURNS.slice(first), ...TURNS.slice(0, first)];
}
