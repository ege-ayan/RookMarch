import { CROSSROADS } from "./crossroads.ts";
import { EISBRUCK } from "./eisbruck/eisbruck.ts";
import { type GameMap, MapId } from "./game-map.ts";
import { KASR_EL_WADI } from "./kasr-el-wadi/kasr-el-wadi.ts";
import { RED_FOUNDRY } from "./red-foundry/red-foundry.ts";
import { SAINTE_AURORE } from "./sainte-aurore/sainte-aurore.ts";

const MAPS: Readonly<Record<MapId, GameMap>> = {
  [MapId.crossroads]: CROSSROADS,
  [MapId.sainteAurore]: SAINTE_AURORE,
  [MapId.redFoundry]: RED_FOUNDRY,
  [MapId.kasrElWadi]: KASR_EL_WADI,
  [MapId.eisbruck]: EISBRUCK,
};

export const MAP_IDS: readonly MapId[] = Object.values(MapId);

export function mapOf(id: MapId): GameMap {
  return MAPS[id];
}
