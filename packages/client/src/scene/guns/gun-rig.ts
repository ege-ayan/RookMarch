import type { GunPose } from "@rookmarch/shared/protocol/poses";
import { GUN_TRAITS, GunKind } from "@rookmarch/shared/vehicles/fixed-gun";
import { Object3D } from "three";

import { type Grips, handsOn, type Mount } from "../soldiers/mount.ts";
import { GUN_VOXEL_METRES, type GunPart } from "./gun-models.ts";

/** Where a gun points. */
export type GunLook = { yaw: number; pitch: number };

/** How a gun hangs that is broken, in radians. */
const BROKEN = { pitch: -0.32, mount: 0.22, base: 0.09 } as const;

/** Where the hands of a gunner belong: on its wheels, at its back, or on the cord that fires it. */
const GRIPS: Readonly<Record<GunKind, { part: GunPart; at: Grips }>> = {
  [GunKind.flak]: {
    part: "mount",
    at: [
      [-4.2, -0.2, 4.6],
      [4.2, -0.2, 4.6],
    ],
  },
  [GunKind.machineGun]: {
    part: "barrel",
    at: [
      [-0.7, -0.9, 4.8],
      [0.7, -0.9, 4.8],
    ],
  },
  [GunKind.heavy]: {
    part: "mount",
    at: [
      [-1.6, -4, 12.5],
      [1.6, -4, 12.5],
    ],
  },
};

/** The joints of one gun. Posed for each gun in turn. */
export class GunRig {
  readonly #base = new Object3D();
  readonly #mount = new Object3D();
  readonly #barrel = new Object3D();

  constructor() {
    this.#base.scale.setScalar(GUN_VOXEL_METRES);
    this.#base.add(this.#mount);
    this.#mount.add(this.#barrel);
  }

  /** Every part of a gun that points there. They are only lent. */
  pose({ kind, place, yaw: front, health }: GunPose, { yaw, pitch }: GunLook): Readonly<Record<GunPart, Object3D>> {
    const isBroken = health === 0;
    this.#base.position.set(...place);
    this.#base.rotation.set(0, front, isBroken ? BROKEN.base : 0);
    this.#mount.position.y = GUN_TRAITS[kind].mount / GUN_VOXEL_METRES;
    this.#mount.rotation.set(0, yaw - front, isBroken ? BROKEN.mount : 0);
    this.#barrel.rotation.x = isBroken ? BROKEN.pitch : pitch;
    this.#base.updateMatrixWorld();
    return { base: this.#base, mount: this.#mount, barrel: this.#barrel };
  }
}

const rig = new GunRig();

/** How whoever points a gun there has hold of it. */
export function crewMount(gun: GunPose, look: GunLook): Mount {
  const { part, at } = GRIPS[gun.kind];
  return { hands: handsOn(rig.pose(gun, look)[part], at), seat: null };
}
