import type { MapId } from "@rookmarch/shared/maps/game-map";

/** Where the files of a release have the maps as they are before a battle. */
export const SAVED_ARENAS = "/arenas/";

/** The path tells the version, so that a server never opens the maps of another release while one still spreads. */
export function savedArena(version: string, id: MapId): string {
  return `${SAVED_ARENAS}${version}/${id}.bin`;
}
