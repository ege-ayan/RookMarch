import type { GunPose } from "@rookmarch/shared/protocol/poses";
import { GunKind } from "@rookmarch/shared/vehicles/fixed-gun";
import { Color, type Group, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { Fleet, type FleetPart } from "../solid/fleet.ts";
import { solidMaterial } from "../solid/solid-material.ts";
import { GUN_MODELS, type GunPart } from "./gun-models.ts";
import { type GunLook, GunRig } from "./gun-rig.ts";

/** `gunner` is where the one behind it points it, null when nobody is there. */
export type ShownGun = { pose: GunPose; gunner: GunLook | null };

/** More than any map has of one kind and make. */
const CAPACITY = 16;
const PARTS: readonly FleetPart<GunPart>[] = [
  { part: "base", capacity: CAPACITY },
  { part: "mount", capacity: CAPACITY },
  { part: "barrel", capacity: CAPACITY },
];

/** How far a gun is raised that nobody has touched, in radians. */
const PITCH_AT_REST: Readonly<Record<GunKind, number>> = {
  [GunKind.flak]: 0.5,
  [GunKind.machineGun]: 0,
  [GunKind.heavy]: 0.12,
};

const SOOTY = new Color("#5c554c");

/** Draws all guns that stand where they are. They stay as their last gunner left them. */
export class GunsView {
  readonly #material: ShaderMaterial;
  readonly #fleet: Fleet<GunPart>;
  readonly #rig = new GunRig();
  readonly #looks = new Map<number, GunLook>();

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze);
    this.#fleet = new Fleet(GUN_MODELS, PARTS, this.#material);
  }

  get group(): Group {
    return this.#fleet.group;
  }

  /** Shows exactly these guns. */
  show(guns: readonly ShownGun[]): void {
    this.#fleet.clear();
    for (const { pose, gunner } of guns) {
      const { id, kind, yaw: front } = pose;
      const { yaw, pitch } = gunner ?? this.#looks.get(id) ?? { yaw: front, pitch: PITCH_AT_REST[kind] };
      this.#looks.set(id, { yaw, pitch });
      const { base, mount, barrel } = this.#rig.pose(pose, { yaw, pitch });
      const tint = pose.health === 0 ? SOOTY : undefined;
      this.#fleet.add(pose, "base", base.matrixWorld, tint);
      this.#fleet.add(pose, "mount", mount.matrixWorld, tint);
      this.#fleet.add(pose, "barrel", barrel.matrixWorld, tint);
    }
    this.#fleet.commit();
  }

  dispose(): void {
    this.#fleet.dispose();
    this.#material.dispose();
  }
}
