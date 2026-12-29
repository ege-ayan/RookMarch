import type { FlatPlace, VehicleSite } from "@rookmarch/shared/maps/game-map";
import { carSites, gunSites, type Stage } from "@rookmarch/shared/maps/stage";
import { tankHull } from "@rookmarch/shared/vehicles/tank-hulls";
import type { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";

import { cellOf, type WalkGrid } from "./walk-grid.ts";

/** Between a light vehicle and whoever is about to get into it. */
const BOARDING_ROOM = 1.3;

/** From here on in the list of goals. The hotspots of the map come first. */
export type FirstGoals = { guns: number; strongholds: number; cars: number };

/** Everywhere that bots go to on foot, in an order that a saved arena counts on. */
export function goalsOnFoot(stage: Stage, grid: WalkGrid): { goals: readonly FlatPlace[]; firstGoal: FirstGoals } {
  const { hotspots, strongholds } = stage.map;
  const guns = gunSites(stage).map(({ place: [x, , z] }) => [x, z] as const);
  const cars = carSites(stage).map((site) => besideCar(grid, site));
  return {
    goals: [...hotspots, ...guns, ...strongholds.map(({ at }) => at), ...cars],
    firstGoal: {
      guns: hotspots.length,
      strongholds: hotspots.length + guns.length,
      cars: hotspots.length + guns.length + strongholds.length,
    },
  };
}

/** Where to get into a light vehicle. Nobody finds a way to its own place while it stands there. */
function besideCar(grid: WalkGrid, { kind, make, place: [x, , z], yaw }: VehicleSite<TankKind>): FlatPlace {
  const { halfWidth } = tankHull({ kind, make }).size;
  const metres = halfWidth + BOARDING_ROOM;
  const sides = [metres, -metres].map((across) => [x + Math.cos(yaw) * across, z - Math.sin(yaw) * across] as const);
  return sides.find(([sideX, sideZ]) => grid.waysFrom(cellOf([sideX, 0, sideZ])).length > 0) ?? [x, z];
}
