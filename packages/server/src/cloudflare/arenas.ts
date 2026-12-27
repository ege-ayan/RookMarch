import type { MapId } from "@rookmarch/shared/maps/game-map";
import { mapOf } from "@rookmarch/shared/maps/maps";
import { buildStage } from "@rookmarch/shared/maps/stage";

import { Arena } from "../match/arena.ts";

const arenas = new Map<MapId, WeakRef<Arena>>();

/**
 * Building a map holds up every other room on this machine, so it is done once for all of them. It takes
 * up too much memory to keep maps on which nobody plays.
 */
export function arenaOf(id: MapId): Arena {
  const known = arenas.get(id)?.deref();
  if (known !== undefined) {
    return known;
  }
  const arena = new Arena(buildStage(mapOf(id)));
  arenas.set(id, new WeakRef(arena));
  return arena;
}
