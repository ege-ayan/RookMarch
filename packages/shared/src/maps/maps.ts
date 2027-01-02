import { BERLIN } from "./berlin/berlin.ts";
import { DUD_PARK } from "./dud-park/dud-park.ts";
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
  [MapId.dudPark]: DUD_PARK,
};

export const MAP_IDS: readonly MapId[] = Object.values(MapId);
/** Those on which two teams can fight. Football has a pitch of its own, and no places worth holding. */
export const BATTLE_MAP_IDS: readonly MapId[] = MAP_IDS.filter((id) => MAPS[id].hotspots.length > 0);
/** Those with a pitch between two goals. */
export const FOOTBALL_MAP_IDS = [MapId.dudPark] as const;

export function mapOf(id: MapId): GameMap {
  return MAPS[id];
}
