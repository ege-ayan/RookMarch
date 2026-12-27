import { MapId } from "@rookmarch/shared/maps/game-map";
import type { RoomSettings } from "@rookmarch/shared/room-plan";
import { Mode } from "@rookmarch/shared/rules";

import type { Random } from "../bots/aim.ts";

/** One or more maps that take turns. */
export type Rotation = readonly [MapId, ...MapId[]];

/** The maps that take turns, in this order. Crossroads is too small for full teams. */
const TURNS = [MapId.sainteAurore, MapId.redFoundry, MapId.kasrElWadi, MapId.eisbruck] as const;

/** Where the dead get up again. */
export const NIGHT_MAPS = [MapId.crossroads] as const;

/** The maps of a room: the one that was asked for again and again, else all in turns from any of them on. */
export function mapsFor({ mode, map }: Pick<RoomSettings, "mode" | "map">, random: Random): Rotation {
  if (mode === Mode.night) {
    return NIGHT_MAPS;
  }
  if (map !== null) {
    return [map];
  }
  const first = Math.floor(random() * TURNS.length);
  return [TURNS[first] ?? TURNS[0], ...TURNS.slice(first + 1), ...TURNS.slice(0, first)];
}
