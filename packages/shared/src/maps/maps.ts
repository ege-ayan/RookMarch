import { CROSSROADS } from "./crossroads.ts";
import { type GameMap, MapId } from "./game-map.ts";
import { SAINTE_AURORE } from "./sainte-aurore/sainte-aurore.ts";

const MAPS: Readonly<Record<MapId, GameMap>> = {
  [MapId.crossroads]: CROSSROADS,
  [MapId.sainteAurore]: SAINTE_AURORE,
};

export const MAP_IDS: readonly MapId[] = Object.values(MapId);

export function mapOf(id: MapId): GameMap {
  return MAPS[id];
}
