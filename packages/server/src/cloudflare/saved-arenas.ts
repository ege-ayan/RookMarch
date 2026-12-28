import type { MapId } from "@rookmarch/shared/maps/game-map";

/** Where the files of a release have the maps as they are before a battle. */
export const SAVED_ARENAS = "/arenas/";

export function savedArena(id: MapId): string {
  return `${SAVED_ARENAS}${id}.bin`;
}
