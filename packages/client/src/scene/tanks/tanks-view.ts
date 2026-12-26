import { shortestTurn } from "@rookmarch/shared/movement/angles";
import type { TankPose } from "@rookmarch/shared/protocol/poses";
import { Team } from "@rookmarch/shared/team";
import { TANKS_PER_TEAM, teamOfTank } from "@rookmarch/shared/vehicles/tank";
import { GUN, HATCH, TURRET_RING } from "@rookmarch/shared/vehicles/turret";
import { Color, Group, InstancedMesh, MathUtils, Object3D, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { modelGeometry } from "../solid/box-model.ts";
import { solidMaterial } from "../solid/solid-material.ts";
import { TANK_MODELS, TANK_VOXEL_METRES, type TankPart } from "./tank-model.ts";

/** `gunner` is where the one in the hatch looks, null when nobody is there. */
export type ShownTank = { pose: TankPose; gunner: { yaw: number; pitch: number } | null };

const PARTS: readonly TankPart[] = ["hull", "turret", "gun", "machineGun"];

const WHOLE = new Color(1, 1, 1);
const BURNT = new Color(0.22, 0.2, 0.19);
/** A tank's paint darkens with damage, by at most this share. */
const SOOT = 0.45;

/** How far a shot throws the gun back, in voxels, and what is left of that after a second. */
const RECOIL = { voxels: 5, leftPerSecond: 0.02 } as const;

/** Draws all tanks, each kind of part of a team in one call. */
export class TanksView {
  readonly group = new Group();
  readonly #rig = new TankRig();
  readonly #material: ShaderMaterial;
  readonly #meshes: Readonly<Record<Team, Readonly<Record<TankPart, InstancedMesh>>>>;
  /** By tank: from 1 just after a shot to 0. */
  readonly #recoils = new Map<number, number>();

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze);
    this.#meshes = { [Team.allies]: this.#meshesOf(Team.allies), [Team.axis]: this.#meshesOf(Team.axis) };
  }

  /** Lets the main gun of a tank kick. */
  fire(tankId: number): void {
    this.#recoils.set(tankId, 1);
  }

  /** Shows exactly these tanks, `seconds` after the last frame. */
  show(tanks: readonly ShownTank[], seconds: number): void {
    for (const mesh of this.#all()) {
      mesh.count = 0;
    }
    for (const { pose, gunner } of tanks) {
      const recoil = (this.#recoils.get(pose.id) ?? 0) * RECOIL.leftPerSecond ** seconds;
      this.#recoils.set(pose.id, recoil);
      const parts = this.#rig.pose(pose, gunner, recoil);
      const color = WHOLE.clone().lerp(BURNT, pose.health === 0 ? 1 : SOOT * (1 - pose.health / 1000));
      for (const part of PARTS) {
        const mesh = this.#meshes[teamOfTank(pose.id)][part];
        mesh.setMatrixAt(mesh.count, parts[part].matrixWorld);
        mesh.setColorAt(mesh.count, color);
        mesh.count += 1;
      }
    }
    for (const mesh of this.#all()) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor !== null) {
        mesh.instanceColor.needsUpdate = true;
      }
    }
  }

  dispose(): void {
    for (const mesh of this.#all()) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.#material.dispose();
  }

  #meshesOf(team: Team): Readonly<Record<TankPart, InstancedMesh>> {
    const meshOf = (part: TankPart): InstancedMesh => {
      const mesh = new InstancedMesh(modelGeometry(TANK_MODELS[team][part]), this.#material, TANKS_PER_TEAM);
      // Its bounds would have to be worked out anew every frame.
      mesh.frustumCulled = false;
      mesh.setColorAt(0, WHOLE);
      this.group.add(mesh);
      return mesh;
    };
    return { hull: meshOf("hull"), turret: meshOf("turret"), gun: meshOf("gun"), machineGun: meshOf("machineGun") };
  }

  #all(): InstancedMesh[] {
    return Object.values(this.#meshes).flatMap((meshes) => Object.values(meshes));
  }
}

/** The joints of one tank. Posed for each tank in turn. */
class TankRig {
  readonly #hull = new Object3D();
  readonly #turret = new Object3D();
  readonly #gun = new Object3D();
  readonly #machineGun = new Object3D();

  constructor() {
    this.#hull.rotation.order = "YXZ";
    this.#machineGun.rotation.order = "YXZ";
    this.#hull.scale.setScalar(TANK_VOXEL_METRES);
    this.#hull.add(this.#turret);
    this.#turret.add(this.#gun, this.#machineGun);
    const inVoxels = (metres: number): number => metres / TANK_VOXEL_METRES;
    this.#turret.position.set(...TURRET_RING).multiplyScalar(1 / TANK_VOXEL_METRES);
    this.#gun.position.set(0, inVoxels(GUN.up), -inVoxels(GUN.ahead));
    this.#machineGun.position.set(...HATCH).multiplyScalar(1 / TANK_VOXEL_METRES);
  }

  /** Every part as this tank holds it. They are only lent. */
  pose(
    { place, yaw, pitch, roll, turretYaw, gunPitch, health }: TankPose,
    gunner: ShownTank["gunner"],
    recoil: number,
  ): Readonly<Record<TankPart, Object3D>> {
    const isWreck = health === 0;
    this.#hull.position.set(...place);
    this.#hull.rotation.set(pitch, yaw, roll);
    // The blast has thrown the turret of a wreck off its ring.
    this.#turret.rotation.set(0, turretYaw + (isWreck ? 0.4 : 0), isWreck ? 0.16 : 0);
    this.#gun.rotation.x = isWreck ? -0.2 : gunPitch;
    this.#gun.position.z = -GUN.ahead / TANK_VOXEL_METRES + recoil * RECOIL.voxels;
    const aside = gunner === null ? 0 : shortestTurn(yaw + turretYaw, gunner.yaw);
    this.#machineGun.rotation.set(gunner === null ? -0.1 : MathUtils.clamp(gunner.pitch, -0.6, 1), aside, 0);
    this.#hull.updateMatrixWorld();
    return { hull: this.#hull, turret: this.#turret, gun: this.#gun, machineGun: this.#machineGun };
  }
}
