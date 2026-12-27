import { CROSSROADS } from "./crossroads.ts";
import { EISBRUCK } from "./eisbruck/eisbruck.ts";
import { type GameMap, MapId } from "./game-map.ts";
import { KASR_EL_WADI } from "./kasr-el-wadi/kasr-el-wadi.ts";
import { RED_FOUNDRY } from "./red-foundry/red-foundry.ts";
import { SAINTE_AURORE } from "./sainte-aurore/sainte-aurore.ts";
import { VAUCLAIR_MILL } from "./vauclair-mill/vauclair-mill.ts";

const MAPS: Readonly<Record<MapId, GameMap>> = {
  [MapId.crossroads]: CROSSROADS,
  [MapId.sainteAurore]: SAINTE_AURORE,
  [MapId.redFoundry]: RED_FOUNDRY,
  [MapId.kasrElWadi]: KASR_EL_WADI,
  [MapId.eisbruck]: EISBRUCK,
  [MapId.vauclairMill]: VAUCLAIR_MILL,
};

export const MAP_IDS: readonly MapId[] = Object.values(MapId);
/** Those on which two teams can meet. The others are for the night alone, and have no places worth holding. */
export const BATTLE_MAP_IDS: readonly MapId[] = MAP_IDS.filter((id) => MAPS[id].hotspots.length > 0);
/** Those on which the dead can get up, and where they do unless somebody asks for another place. */
export const NIGHT_MAP_IDS: readonly MapId[] = MAP_IDS.filter((id) => MAPS[id].night !== null);
export const NIGHT_MAP = MapId.vauclairMill;

export function mapOf(id: MapId): GameMap {
  return MAPS[id];
}
