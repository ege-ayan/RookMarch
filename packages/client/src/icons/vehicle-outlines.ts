import type { Position } from "@rookmarch/shared/movement/collision";
import { TEAMS } from "@rookmarch/shared/team";
import { PLANE_KINDS } from "@rookmarch/shared/vehicles/plane-kinds";
import { VehicleKind } from "@rookmarch/shared/vehicles/seats";
import { tankBuild } from "@rookmarch/shared/vehicles/tank-builds";
import { TANK_KINDS, type TankType } from "@rookmarch/shared/vehicles/tank-kinds";
import { planeModel, tankModel, type VehicleModel } from "@rookmarch/shared/vehicles/vehicle-model";

import { PLANE_MODELS } from "../scene/planes/plane-models.ts";
import { RUBBER, TRACK } from "../scene/tanks/paints.ts";
import { runningGear } from "../scene/tanks/running-gear.ts";
import { TANK_MODELS } from "../scene/tanks/tank-models.ts";
import { TANK_VOXEL_METRES } from "../scene/tanks/tank-parts.ts";
import {
  type Aspect,
  fromAbove,
  fromAboveAcross,
  fromTheRight,
  type Outline,
  outlineOf,
  type Part,
} from "./outline.ts";

type Drawn = { model: VehicleModel; icon: Outline; plan: Outline };

export const EVERY_VEHICLE: readonly VehicleModel[] = TEAMS.flatMap((make) => [
  ...TANK_KINDS.map((kind) => tankModel({ kind, make })),
  ...PLANE_KINDS.map((kind) => planeModel({ kind, make })),
]);

/** Worked out once, when the first of them is asked for. */
let drawings: ReadonlyMap<string, Drawn> | null = null;

/** A tank from its side, and an aircraft from above, pointing to the right. */
export function vehicleOutline(model: VehicleModel): Outline {
  return drawingOf(model).icon;
}

/** A vehicle on a map, pointing to the top. Its middle is at 0, 0. */
export function vehiclePlan(model: VehicleModel): Outline {
  return drawingOf(model).plan;
}

function drawingOf(model: VehicleModel): Drawn {
  drawings ??= new Map(EVERY_VEHICLE.map((one) => [keyOf(one), drawn(one)]));
  return drawings.get(keyOf(model)) ?? drawn(model);
}

function keyOf({ type, kind, make }: VehicleModel): string {
  return `${type} ${kind} ${make}`;
}

function drawn(model: VehicleModel): Drawn {
  if (model.type === VehicleKind.tank) {
    return { model, icon: tankFrom(model, fromTheRight), plan: tankFrom(model, fromAbove) };
  }
  const { airframe, canopy } = PLANE_MODELS[model.kind][model.make];
  const parts = [{ solids: [...airframe, ...canopy] }];
  return { model, icon: outlineOf(parts, fromAboveAcross), plan: outlineOf(parts, fromAbove) };
}

function tankFrom(type: TankType, aspect: Aspect): Outline {
  const { hull: upper, gear, turret, gun } = TANK_MODELS[type.kind][type.make];
  const hull = [...runningGear(gear), ...upper];
  const { ring, gun: mount } = tankBuild(type);
  const parts: readonly Part[] = [
    { solids: hull.filter(({ color }) => color !== TRACK && color !== RUBBER) },
    { solids: hull.filter(({ color }) => color === TRACK), isDim: true },
    { solids: hull.filter(({ color }) => color === RUBBER) },
    { solids: gun, at: inVoxels([ring[0], ring[1] + mount.up, ring[2] - mount.ahead]) },
    { solids: turret, at: inVoxels(ring) },
  ];
  return outlineOf(parts, aspect);
}

function inVoxels([x, y, z]: Position): Position {
  return [x / TANK_VOXEL_METRES, y / TANK_VOXEL_METRES, z / TANK_VOXEL_METRES];
}
