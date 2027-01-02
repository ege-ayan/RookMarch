import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlanePose, TankPose } from "@rookmarch/shared/protocol/poses";
import { plus, turnedOut } from "@rookmarch/shared/vehicles/attitude";
import { isStillOn } from "@rookmarch/shared/vehicles/plane-faults";
import { Color, Object3D, Vector3 } from "three";

import type { Marker } from "./night/night-light.ts";
import { PLANE_MODELS } from "./planes/plane-models.ts";
import { PLANE_VOXEL_METRES } from "./planes/plane-parts.ts";
import type { Sway } from "./tanks/suspension.ts";
import { TANK_MODELS } from "./tanks/tank-models.ts";
import { TankRig } from "./tanks/tank-rig.ts";

/** Radians that the lamps of a tank point down, and the landing light of an aircraft. */
const DIPPED = { tank: 0.045, plane: 0.12 } as const;
/** Red on the left, green on the right and white behind, as on a ship. */
const PORT = new Color("#ff3a2c");
const STARBOARD = new Color("#3cff6a");
const STERN = new Color("#fff4dc");
/** The lights on its tips are seen from ahead and from their own side: one metre long, this goes the middle of that way. */
const [OUTWARDS, AHEAD] = [0.82, 0.57];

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

/** The landing light of an aircraft, or null once it is gone with its wing. */
export function landingLightOf(plane: PlanePose): Headlamps | null {
  const { landing } = PLANE_MODELS[plane.kind][plane.make].lights;
  if (!isStillOn(plane, landing[0] * PLANE_VOXEL_METRES)) {
    return null;
  }
  return {
    lamps: [onPlane(plane, landing)],
    towards: turnedOut(plane, [0, -Math.sin(DIPPED.plane), -Math.cos(DIPPED.plane)]),
  };
}

/** The lights that tell others where an aircraft is and which way it flies. They light up nothing. */
export function markersOf(plane: PlanePose): Marker[] {
  const { tip, tail } = PLANE_MODELS[plane.kind][plane.make].lights;
  const [x, y, z] = tip;
  const port = { place: onPlane(plane, [-x, y, z]), towards: turnedOut(plane, [-OUTWARDS, 0, -AHEAD]), color: PORT };
  const starboard = { place: onPlane(plane, tip), towards: turnedOut(plane, [OUTWARDS, 0, -AHEAD]), color: STARBOARD };
  return [
    ...(isStillOn(plane, -x * PLANE_VOXEL_METRES) ? [port] : []),
    ...(isStillOn(plane, x * PLANE_VOXEL_METRES) ? [starboard] : []),
    { place: onPlane(plane, tail), towards: turnedOut(plane, [0, 0, 1]), color: STERN },
  ];
}

function onPlane(plane: PlanePose, [x, y, z]: Position): Position {
  const metres: Position = [x * PLANE_VOXEL_METRES, y * PLANE_VOXEL_METRES, z * PLANE_VOXEL_METRES];
  return plus(plane.place, turnedOut(plane, metres));
}
