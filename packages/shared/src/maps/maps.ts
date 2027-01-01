import { BERLIN } from "./berlin/berlin.ts";
import { DUD_PARK } from "./dud-park/dud-park.ts";
import { EL_GUETTAR } from "./el-guettar/el-guettar.ts";
import { type GameMap, MapId } from "./game-map.ts";
import { HOTEL_MORGENRUH } from "./hotel-morgenruh/hotel-morgenruh.ts";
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
  [MapId.hotelMorgenruh]: HOTEL_MORGENRUH,
  [MapId.dudPark]: DUD_PARK,
};

export const MAP_IDS: readonly MapId[] = Object.values(MapId);
/** Those on which two teams can fight. The others are for the night or for football, and have no places worth holding. */
export const BATTLE_MAP_IDS: readonly MapId[] = MAP_IDS.filter((id) => MAPS[id].hotspots.length > 0);
/** Those on which the dead can get up. */
export const NIGHT_MAP_IDS: readonly MapId[] = MAP_IDS.filter((id) => MAPS[id].night !== null);
/** Those with a pitch between two goals. */
export const FOOTBALL_MAP_IDS = [MapId.dudPark] as const;

export function mapOf(id: MapId): GameMap {
  return MAPS[id];
}
