import { tankBuild } from "@rookmarch/shared/vehicles/tank-builds";
import type { TankType } from "@rookmarch/shared/vehicles/tank-kinds";

import { isTracked } from "../tanks/running-gear.ts";
import { TANK_MODELS } from "../tanks/tank-models.ts";
import { TANK_VOXEL_METRES } from "../tanks/tank-parts.ts";
import { carInsides } from "./car-insides.ts";
import type { Opened } from "./opened.ts";
import { tankInsides } from "./tank-insides.ts";

/** Whatever drives, on tracks or on wheels. */
export function openedTank(type: TankType): Opened {
  const { hull, turret, gun, gear } = TANK_MODELS[type.kind][type.make];
  const build = tankBuild(type);
  const [x, y, z] = build.ring;
  return {
    voxelMetres: TANK_VOXEL_METRES,
    ring: [x / TANK_VOXEL_METRES, y / TANK_VOXEL_METRES, z / TANK_VOXEL_METRES],
    shells: [
      { solids: hull, isPlated: true },
      { solids: turret, isInTurret: true, isPlated: true },
      {
        solids: gun,
        isInTurret: true,
        at: [0, build.gun.up / TANK_VOXEL_METRES, -build.gun.ahead / TANK_VOXEL_METRES],
      },
    ],
    insides: isTracked(gear) ? tankInsides(type, gear) : carInsides(type.make, build, gear),
  };
}
