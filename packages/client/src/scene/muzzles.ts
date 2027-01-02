import type { Position } from "@rookmarch/shared/movement/collision";
import type { GunPose, PlanePose, TankPose } from "@rookmarch/shared/protocol/poses";
import { TEAMS, type Team } from "@rookmarch/shared/team";
import { plus, turnedOut } from "@rookmarch/shared/vehicles/attitude";
import { GunKind } from "@rookmarch/shared/vehicles/fixed-gun";
import { isStillOn } from "@rookmarch/shared/vehicles/plane-faults";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import { type Object3D, Vector3 } from "three";

import { GUN_MODELS } from "./guns/gun-models.ts";
import { type GunLook, GunRig } from "./guns/gun-rig.ts";
import { PLANE_MODELS } from "./planes/plane-models.ts";
import { PLANE_VOXEL_METRES } from "./planes/plane-parts.ts";
import { tipsOf } from "./solid/muzzle-tips.ts";
import type { Sway } from "./tanks/suspension.ts";
import { eachTank } from "./tanks/tank-models.ts";
import { TankRig } from "./tanks/tank-rig.ts";

const TANK_TIPS = eachTank(({ gun, machineGun }) => ({ gun: tipsOf(gun), machineGun: tipsOf(machineGun) }));
const GUN_TIPS: ReadonlyMap<string, readonly Position[]> = new Map(
  Object.values(GunKind).flatMap((kind) =>
    TEAMS.map((make) => [nameOf(kind, make), tipsOf(GUN_MODELS[kind][make].barrel)] as const),
  ),
);

const tankRig = new TankRig();
const gunRig = new GunRig();

/** Where the main gun of a tank ends in the picture, one place for each barrel. */
export function mainGunMuzzles(tank: TankPose, sway: Sway): Position[] {
  return onPart(tankRig.pose({ tank, gunner: null }, 0, sway).gun, TANK_TIPS[tank.kind][tank.make].gun);
}

/** The same for the gun of whoever looks out of its hatch, or stands in the back of a car. */
export function gunnersMuzzles(tank: TankPose, gunner: GunLook, sway: Sway): Position[] {
  const { gun, machineGun } = tankRig.pose({ tank, gunner }, 0, sway);
  const tips = TANK_TIPS[tank.kind][tank.make];
  return tank.kind === TankKind.car ? onPart(gun, tips.gun) : onPart(machineGun, tips.machineGun);
}

/** The same for a gun that stands on the ground. */
export function fixedMuzzles(gun: GunPose, look: GunLook): Position[] {
  return onPart(gunRig.pose(gun, look).barrel, GUN_TIPS.get(nameOf(gun.kind, gun.make)) ?? []);
}

export function planeMuzzles(plane: PlanePose): Position[] {
  const { muzzles } = PLANE_MODELS[plane.kind][plane.make];
  const left = muzzles.filter(([x]) => isStillOn(plane, x * PLANE_VOXEL_METRES));
  return left.map(([x, y, z]) => {
    return plus(
      plane.place,
      turnedOut(plane, [x * PLANE_VOXEL_METRES, y * PLANE_VOXEL_METRES, z * PLANE_VOXEL_METRES]),
    );
  });
}

function onPart(part: Object3D, tips: readonly Position[]): Position[] {
  return tips.map((tip) => part.localToWorld(new Vector3(...tip)).toArray());
}

function nameOf(kind: GunKind, make: Team): string {
  return `${kind} ${make}`;
}
