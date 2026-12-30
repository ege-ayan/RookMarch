import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlanePose, TankPose } from "@rookmarch/shared/protocol/poses";
import { plus, turnedOut } from "@rookmarch/shared/vehicles/attitude";
import { Object3D, Vector3 } from "three";

import { PLANE_MODELS } from "./planes/plane-models.ts";
import { PLANE_VOXEL_METRES } from "./planes/plane-parts.ts";
import { cornersOf, type Solid } from "./solid/box-model.ts";
import type { Sway } from "./tanks/suspension.ts";
import { TANK_MODELS } from "./tanks/tank-models.ts";
import { TankRig } from "./tanks/tank-rig.ts";

/** Radians that the lamps of a tank point down, and the landing light of an aircraft. */
const DIPPED = { tank: 0.045, plane: 0.12 } as const;
/** Where along its wing an aircraft has its landing light, from the middle to the tip. */
const LANDING_LIGHT = 0.42;

/** Where some lamps are, and the way that they point, which is one metre long. */
export type Headlamps = { lamps: readonly Position[]; towards: Position };

const rig = new TankRig();
const ahead = new Object3D();

/** The lamps on the hull of a tank or a car, as the picture shows it. */
export function headlampsOf(tank: TankPose, sway: Sway): Headlamps {
  const { hull } = rig.pose({ tank, gunner: null }, 0, sway);
  const { lamps } = TANK_MODELS[tank.kind][tank.make];
  ahead.rotation.set(-DIPPED.tank, 0, 0);
  const towards = new Vector3(0, 0, -1).applyEuler(ahead.rotation).transformDirection(hull.matrixWorld);
  return { lamps: lamps.map((lamp) => hull.localToWorld(new Vector3(...lamp)).toArray()), towards: towards.toArray() };
}

/** The landing light of an aircraft in its left wing, and where the coloured lights on its tips are. */
export function planeLamps(plane: PlanePose): Headlamps & { left: Position; right: Position } {
  const [x, y, z] = wingTipOf(PLANE_MODELS[plane.kind][plane.make].airframe);
  const at = (side: number, share: number, forwards: number): Position => {
    const metres: Position = [side * x * share, y * share, z * share - forwards];
    return plus(plane.place, turnedOut(plane, metres));
  };
  return {
    lamps: [at(-1, LANDING_LIGHT, 1.3)],
    towards: turnedOut(plane, [0, -Math.sin(DIPPED.plane), -Math.cos(DIPPED.plane)]),
    left: at(-1, 1, 0),
    right: at(1, 1, 0),
  };
}

const tips = new Map<readonly Solid[], Position>();

/** The end of the right wing, in metres from the middle. */
function wingTipOf(airframe: readonly Solid[]): Position {
  const known = tips.get(airframe);
  if (known !== undefined) {
    return known;
  }
  const corners = airframe.flatMap(cornersOf);
  const farthest = Math.max(...corners.map(([x]) => x));
  const end = corners.filter(([x]) => x > farthest - 1);
  const mean = (axis: 0 | 1 | 2): number =>
    (end.reduce((sum, corner) => sum + corner[axis], 0) / end.length) * PLANE_VOXEL_METRES;
  const tip: Position = [mean(0), mean(1), mean(2)];
  tips.set(airframe, tip);
  return tip;
}
