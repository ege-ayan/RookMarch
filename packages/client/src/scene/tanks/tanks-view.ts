import type { Position } from "@rookmarch/shared/movement/collision";
import type { TankPose } from "@rookmarch/shared/protocol/poses";
import { tankTraits } from "@rookmarch/shared/vehicles/tank-traits";
import { Color, Group, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { Fleet, type FleetPart, type Model } from "../solid/fleet.ts";
import { glassMaterial, solidMaterial } from "../solid/solid-material.ts";
import { GearView } from "./gear-view.ts";
import { beltsOf } from "./running-gear.ts";
import { type Driving, Suspension } from "./suspension.ts";
import { eachTank } from "./tank-models.ts";
import type { TankPart } from "./tank-parts.ts";
import { type BodyPart, type GunnerLook, TankRig } from "./tank-rig.ts";

/** `gunner` is where the one in the hatch looks, null when nobody is there. */
export type ShownTank = { pose: TankPose; gunner: GunnerLook | null };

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

/** What is left of how far a shot has thrown the gun back after a second. */
const RECOIL_LEFT_PER_SECOND = 0.02;

/** Draws all tanks. */
export class TanksView {
  readonly group = new Group();
  readonly #rig = new TankRig();
  readonly #material: ShaderMaterial;
  readonly #fleet: Fleet<BodyPart>;
  readonly #gear: GearView;
  readonly #glass: ShaderMaterial;
  readonly #panes: Fleet<"panes">;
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
    this.#glass = glassMaterial(haze);
    this.#panes = new Fleet(
      eachTank(({ panes = [] }) => ({ panes })),
      [{ part: "panes", capacity: CAPACITY }],
      this.#glass,
    );
    this.group.add(this.#fleet.group, this.#gear.group, this.#panes.group);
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
    this.#panes.clear();
    for (const { pose, gunner } of tanks) {
      const recoil = (this.#recoils.get(pose.id) ?? 0) * RECOIL_LEFT_PER_SECOND ** seconds;
      this.#recoils.set(pose.id, recoil);
      const springs = this.#springsOf(pose, seconds);
      const parts = this.#rig.pose({ tank: pose, gunner }, recoil, springs);
      const damage = 1 - pose.health / tankTraits(pose).health;
      const tint = WHOLE.clone().lerp(BURNT, pose.health === 0 ? 1 : SOOT * damage);
      for (const { part } of PARTS) {
        this.#fleet.add(pose, part, parts[part].matrixWorld, tint);
      }
      // The blast leaves no glass in its frame.
      if (pose.health > 0) {
        this.#panes.add(pose, "panes", parts.hull.matrixWorld);
      }
      const metres = Math.hypot(pose.place[0] - x, pose.place[2] - z);
      this.#gear.add(pose, { at: parts.belts.matrixWorld, metres }, springs.rolled, tint);
    }
    this.#fleet.commit();
    this.#gear.commit();
    this.#panes.commit();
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
    this.#panes.dispose();
    this.#glass.dispose();
    this.#material.dispose();
  }
}
