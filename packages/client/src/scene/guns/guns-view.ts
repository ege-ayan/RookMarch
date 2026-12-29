import type { GunPose } from "@rookmarch/shared/protocol/poses";
import { GUN_TRAITS, GunKind } from "@rookmarch/shared/vehicles/fixed-gun";
import { Color, type Group, Object3D, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { Fleet, type FleetPart } from "../solid/fleet.ts";
import { solidMaterial } from "../solid/solid-material.ts";
import { GUN_MODELS, GUN_VOXEL_METRES, type GunPart } from "./gun-models.ts";

type Look = { yaw: number; pitch: number };

/** `gunner` is where the one behind it points it, null when nobody is there. */
export type ShownGun = { pose: GunPose; gunner: Look | null };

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

/** How a gun hangs that is broken, in radians, and how sooty it is. */
const BROKEN = { pitch: -0.32, mount: 0.22, base: 0.09, soot: new Color("#5c554c") } as const;

/** Draws all guns that stand where they are. They stay as their last gunner left them. */
export class GunsView {
  readonly #material: ShaderMaterial;
  readonly #fleet: Fleet<GunPart>;
  readonly #base = new Object3D();
  readonly #mount = new Object3D();
  readonly #barrel = new Object3D();
  readonly #looks = new Map<number, Look>();

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze);
    this.#fleet = new Fleet(GUN_MODELS, PARTS, this.#material);
    this.#base.scale.setScalar(GUN_VOXEL_METRES);
    this.#base.add(this.#mount);
    this.#mount.add(this.#barrel);
  }

  get group(): Group {
    return this.#fleet.group;
  }

  /** Shows exactly these guns. */
  show(guns: readonly ShownGun[]): void {
    this.#fleet.clear();
    for (const { pose, gunner } of guns) {
      const { id, kind, place, yaw: front } = pose;
      const { yaw, pitch } = gunner ?? this.#looks.get(id) ?? { yaw: front, pitch: PITCH_AT_REST[kind] };
      this.#looks.set(id, { yaw, pitch });
      this.#base.position.set(...place);
      this.#base.rotation.y = front;
      this.#mount.position.y = GUN_TRAITS[kind].mount / GUN_VOXEL_METRES;
      const isBroken = pose.health === 0;
      this.#base.rotation.z = isBroken ? BROKEN.base : 0;
      this.#mount.rotation.set(0, yaw - front, isBroken ? BROKEN.mount : 0);
      this.#barrel.rotation.x = isBroken ? BROKEN.pitch : pitch;
      this.#base.updateMatrixWorld();
      const tint = isBroken ? BROKEN.soot : undefined;
      this.#fleet.add(pose, "base", this.#base.matrixWorld, tint);
      this.#fleet.add(pose, "mount", this.#mount.matrixWorld, tint);
      this.#fleet.add(pose, "barrel", this.#barrel.matrixWorld, tint);
    }
    this.#fleet.commit();
  }

  dispose(): void {
    this.#fleet.dispose();
    this.#material.dispose();
  }
}
