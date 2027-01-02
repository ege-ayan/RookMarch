import { BERLIN } from "./berlin/berlin.ts";
import { EL_GUETTAR } from "./el-guettar/el-guettar.ts";
import { type GameMap, MapId } from "./game-map.ts";
import { MORTAIN } from "./mortain/mortain.ts";
import { PROKHOROVKA } from "./prokhorovka/prokhorovka.ts";
import { STALINGRAD } from "./stalingrad/stalingrad.ts";
import { TRIESTE } from "./trieste/trieste.ts";

const MAPS: Readonly<Record<MapId, GameMap>> = {
  [MapId.stalingrad]: STALINGRAD,
  [MapId.elGuettar]: EL_GUETTAR,
  [MapId.berlin]: BERLIN,
  [MapId.mortain]: MORTAIN,
  [MapId.prokhorovka]: PROKHOROVKA,
  [MapId.trieste]: TRIESTE,
};

export const MAP_IDS: readonly MapId[] = Object.values(MapId);

export function mapOf(id: MapId): GameMap {
  return MAPS[id];
}
