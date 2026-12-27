import { ARSENAL } from "@rookmarch/shared/combat/arsenal";
import { type FirearmState, loaded } from "@rookmarch/shared/combat/firearm";
import { type VehicleSite, villageGuns } from "@rookmarch/shared/maps/village";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { GunPose } from "@rookmarch/shared/protocol/poses";
import { GUN_TRAITS, type GunKind } from "@rookmarch/shared/vehicles/fixed-gun";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

/** A gun that stands where it is. Nothing destroys it, but its gunner stands in the open. */
export type FixedGun = Omit<VehicleSite<GunKind>, "place" | "team"> & {
  readonly id: number;
  place: Position;
  gun: FirearmState;
  gunnerId: number | null;
};

/** All fixed guns of a match. */
export class Battery {
  readonly #world: VoxelWorld;
  readonly #guns: readonly FixedGun[];

  constructor(world: VoxelWorld) {
    this.#world = world;
    this.#guns = villageGuns(world).map(({ kind, make, place, yaw }, id) => {
      return { id, kind, make, place, yaw, gun: loaded(ARSENAL[GUN_TRAITS[kind].weapon]), gunnerId: null };
    });
  }

  get poses(): GunPose[] {
    return this.#guns.map(({ id, kind, make, place, yaw, gunnerId }) => ({ id, kind, make, place, yaw, gunnerId }));
  }

  /** Puts every gun on the ground as it is now. */
  settle(): void {
    for (const [id, { place }] of villageGuns(this.#world).entries()) {
      this.gunOf(id).place = place;
    }
  }

  gunOf(gunId: number): FixedGun {
    const gun = this.#guns[gunId];
    if (gun === undefined) {
      throw new RangeError(`There is no gun ${gunId}.`);
    }
    return gun;
  }
}
