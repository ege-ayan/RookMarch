import type { Area, GameMap } from "@rookmarch/shared/maps/game-map";
import { WORLD_METRES } from "@rookmarch/shared/world/dimensions";

const EVERYTHING: Area = { x: 0, z: 0, width: WORLD_METRES.x, depth: WORLD_METRES.z };

/** What the plan of a map shows: all of it, or only where the dead get to if nobody else goes there. */
export function plannedArea({ hotspots, night }: GameMap): Area {
  return hotspots.length === 0 && night !== null ? night.area : EVERYTHING;
}
