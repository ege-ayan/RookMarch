import { shortestTurn } from "@rookmarch/shared/movement/angles";
import type { TankPose } from "@rookmarch/shared/protocol/poses";
import { tankBuild } from "@rookmarch/shared/vehicles/tank-builds";
import { tankTraits } from "@rookmarch/shared/vehicles/tank-traits";
import { MathUtils, Object3D } from "three";

import type { Suspension } from "./suspension.ts";
import { TANK_VOXEL_METRES, type TankPart } from "./tank-parts.ts";

/** Where the one in the hatch looks. */
export type GunnerLook = { yaw: number; pitch: number };

export type BodyPart = TankPart | "belts";

/** How far a shot throws the gun back. */
const RECOIL_VOXELS = 5;

/** The joints of one tank. Posed for each tank in turn. */
export class TankRig {
  /** Stands on the ground as the tracks do. The hull rests on it. */
  readonly #tracks = new Object3D();
  readonly #hull = new Object3D();
  readonly #turret = new Object3D();
  readonly #gun = new Object3D();
  readonly #machineGun = new Object3D();

  constructor() {
    this.#tracks.rotation.order = "YXZ";
    this.#machineGun.rotation.order = "YXZ";
    this.#gun.rotation.order = "YXZ";
    this.#tracks.scale.setScalar(TANK_VOXEL_METRES);
    this.#tracks.add(this.#hull);
    this.#hull.add(this.#turret);
    this.#turret.add(this.#gun, this.#machineGun);
  }

  /** Every part as this tank holds it. They are only lent. */
  pose(
    { tank, gunner }: { tank: Omit<TankPose, "id">; gunner: GunnerLook | null },
    recoil: number,
    springs: Pick<Suspension, "lift" | "pitch" | "roll">,
  ): Readonly<Record<BodyPart, Object3D>> {
    const { place, yaw, pitch, roll, turretYaw, gunPitch, health } = tank;
    const { ring, gun, hatch } = tankBuild(tank);
    const isCar = tankTraits(tank).gun === null;
    const isWreck = health === 0;
    this.#tracks.position.set(...place);
    this.#tracks.rotation.set(pitch, yaw, roll);
    this.#hull.position.y = springs.lift / TANK_VOXEL_METRES;
    this.#hull.rotation.set(springs.pitch, 0, springs.roll);
    // The blast has thrown the turret of a wreck off its ring.
    this.#turret.rotation.set(0, turretYaw + (isWreck ? 0.4 : 0), isWreck ? 0.16 : 0);
    this.#turret.position.set(...ring).multiplyScalar(1 / TANK_VOXEL_METRES);
    this.#gun.position.set(0, gun.up, -gun.ahead).multiplyScalar(1 / TANK_VOXEL_METRES);
    this.#gun.position.z += recoil * RECOIL_VOXELS;
    this.#machineGun.position.set(...hatch).multiplyScalar(1 / TANK_VOXEL_METRES);
    const aside = gunner === null ? 0 : shortestTurn(yaw + turretYaw, gunner.yaw);
    const raised = gunner === null ? -0.1 : MathUtils.clamp(gunner.pitch, -0.6, 1);
    this.#machineGun.rotation.set(raised, aside, 0);
    // The only gun of a car goes where its gunner points it.
    const [turned, tilted] = isCar ? [aside, raised] : [0, gunPitch];
    this.#gun.rotation.set(isWreck ? -0.2 : tilted, turned, 0);
    this.#tracks.updateMatrixWorld();
    return {
      belts: this.#tracks,
      hull: this.#hull,
      turret: this.#turret,
      gun: this.#gun,
      machineGun: this.#machineGun,
    };
  }
}
