import { BERLIN } from "./berlin/berlin.ts";
import { CROSSROADS } from "./crossroads.ts";
import { EL_GUETTAR } from "./el-guettar/el-guettar.ts";
import { type GameMap, MapId } from "./game-map.ts";
import { HOLLENFELS } from "./hollenfels/hollenfels.ts";
import { MORTAIN } from "./mortain/mortain.ts";
import { PROKHOROVKA } from "./prokhorovka/prokhorovka.ts";
import { SALTGRAVE } from "./saltgrave/saltgrave.ts";
import { STALINGRAD } from "./stalingrad/stalingrad.ts";
import { TRIESTE } from "./trieste/trieste.ts";
import { VAUCLAIR_MILL } from "./vauclair-mill/vauclair-mill.ts";

const MAPS: Readonly<Record<MapId, GameMap>> = {
  [MapId.crossroads]: CROSSROADS,
  [MapId.stalingrad]: STALINGRAD,
  [MapId.elGuettar]: EL_GUETTAR,
  [MapId.berlin]: BERLIN,
  [MapId.mortain]: MORTAIN,
  [MapId.prokhorovka]: PROKHOROVKA,
  [MapId.trieste]: TRIESTE,
  [MapId.vauclairMill]: VAUCLAIR_MILL,
  [MapId.hollenfels]: HOLLENFELS,
  [MapId.saltgrave]: SALTGRAVE,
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
