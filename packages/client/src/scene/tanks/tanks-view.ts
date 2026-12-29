import { shortestTurn } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { TankPose } from "@rookmarch/shared/protocol/poses";
import { tankBuild } from "@rookmarch/shared/vehicles/tank-builds";
import { tankTraits } from "@rookmarch/shared/vehicles/tank-traits";
import { Color, Group, MathUtils, Object3D, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { Fleet, type FleetPart, type Model } from "../solid/fleet.ts";
import { solidMaterial } from "../solid/solid-material.ts";
import { GearView } from "./gear-view.ts";
import { beltsOf } from "./running-gear.ts";
import { type Driving, Suspension } from "./suspension.ts";
import { eachTank } from "./tank-models.ts";
import { TANK_VOXEL_METRES, type TankPart } from "./tank-parts.ts";

/** `gunner` is where the one in the hatch looks, null when nobody is there. */
export type ShownTank = { pose: TankPose; gunner: { yaw: number; pitch: number } | null };

type BodyPart = TankPart | "belts";

/** More than any map has of one model. */
const CAPACITY = 8;
const UPPER_PARTS: readonly TankPart[] = ["hull", "turret", "gun", "machineGun"];
const PARTS: readonly FleetPart<BodyPart>[] = [...UPPER_PARTS, "belts" as const].map((part) => ({
  part,
  capacity: CAPACITY,
}));

const STANDING: Driving = { speed: 0, turn: 0 };
const WHOLE = new Color(1, 1, 1);
const BURNT = new Color(0.22, 0.2, 0.19);
/** A tank's paint darkens with damage, by at most this share. */
const SOOT = 0.45;

/** How far a shot throws the gun back, in voxels, and what is left of that after a second. */
const RECOIL = { voxels: 5, leftPerSecond: 0.02 } as const;

/** Draws all tanks. */
export class TanksView {
  readonly group = new Group();
  readonly #rig = new TankRig();
  readonly #material: ShaderMaterial;
  readonly #fleet: Fleet<BodyPart>;
  readonly #gear: GearView;
  readonly #springs = new Map<number, Suspension>();
  /** By tank: from 1 just after a shot to 0. */
  readonly #recoils = new Map<number, number>();
  /** Shots that the springs have not felt yet, by tank. */
  readonly #kicks = new Map<number, number>();

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze);
    this.#fleet = new Fleet(
      eachTank((model): Model<BodyPart> => ({ ...model, belts: beltsOf(model.gear) })),
      PARTS,
      this.#material,
    );
    this.#gear = new GearView(this.#material);
    this.group.add(this.#fleet.group, this.#gear.group);
  }

  /** All but what turns below: its shadow is lost in that of the hull. */
  get casters(): Group {
    return this.#fleet.group;
  }

  /** Lets the main gun of a tank kick. `strength` is 1 for a cannon. */
  fire(tankId: number, strength: number): void {
    this.#recoils.set(tankId, strength);
    this.#kicks.set(tankId, strength);
  }

  /** Shows exactly these tanks, `seconds` after the last frame, to eyes at this place. */
  show(tanks: readonly ShownTank[], [x, , z]: Position, seconds: number): void {
    this.#fleet.clear();
    this.#gear.clear();
    for (const { pose, gunner } of tanks) {
      const recoil = (this.#recoils.get(pose.id) ?? 0) * RECOIL.leftPerSecond ** seconds;
      this.#recoils.set(pose.id, recoil);
      const springs = this.#springsOf(pose, seconds);
      const parts = this.#rig.pose({ tank: pose, gunner }, recoil, springs);
      const damage = 1 - pose.health / tankTraits(pose).health;
      const tint = WHOLE.clone().lerp(BURNT, pose.health === 0 ? 1 : SOOT * damage);
      for (const { part } of PARTS) {
        this.#fleet.add(pose, part, parts[part].matrixWorld, tint);
      }
      const metres = Math.hypot(pose.place[0] - x, pose.place[2] - z);
      this.#gear.add(pose, { at: parts.belts.matrixWorld, metres }, springs.rolled, tint);
    }
    this.#fleet.commit();
    this.#gear.commit();
  }

  #springsOf({ id, speed, turn, turretYaw, health }: TankPose, seconds: number): Suspension {
    const springs = this.#springs.get(id) ?? new Suspension();
    this.#springs.set(id, springs);
    const kick = this.#kicks.get(id);
    if (kick !== undefined) {
      springs.fire(kick, turretYaw);
      this.#kicks.delete(id);
    }
    springs.advance(health === 0 ? STANDING : { speed, turn }, seconds);
    return springs;
  }

  dispose(): void {
    this.#fleet.dispose();
    this.#gear.dispose();
    this.#material.dispose();
  }
}

/** The joints of one tank. Posed for each tank in turn. */
class TankRig {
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
    { tank, gunner }: { tank: TankPose; gunner: ShownTank["gunner"] },
    recoil: number,
    springs: Suspension,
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
    this.#gun.position.z += recoil * RECOIL.voxels;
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
