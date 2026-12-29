import { ARSENAL } from "@rookmarch/shared/combat/arsenal";
import { type FirearmState, loaded } from "@rookmarch/shared/combat/firearm";
import type { VehicleSite } from "@rookmarch/shared/maps/game-map";
import { gunSites, type Stage } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { GunPose } from "@rookmarch/shared/protocol/poses";
import { GUN_TRAITS, type GunKind } from "@rookmarch/shared/vehicles/fixed-gun";

/** A gun that stands where it is. Once it is broken it stays so until somebody repairs it. */
export type FixedGun = Omit<VehicleSite<GunKind>, "place" | "team"> & {
  readonly id: number;
  place: Position;
  gun: FirearmState;
  gunnerId: number | null;
  health: number;
};

/** All fixed guns of a match. */
export class Battery {
  readonly #stage: Stage;
  readonly #guns: readonly FixedGun[];

  constructor(stage: Stage) {
    this.#stage = stage;
    this.#guns = gunSites(stage).map(({ kind, make, place, yaw }, id) => {
      const { weapon, health } = GUN_TRAITS[kind];
      return { id, kind, make, place, yaw, gun: loaded(ARSENAL[weapon]), gunnerId: null, health };
    });
  }

  get poses(): GunPose[] {
    return this.#guns.map(({ gun: _, ...pose }) => pose);
  }

  /** Puts every gun on the ground as it is now. */
  settle(): void {
    for (const [id, { place }] of gunSites(this.#stage).entries()) {
      this.gunOf(id).place = place;
    }
  }

  /** True when that breaks it. */
  suffer(gunId: number, damage: number): boolean {
    const gun = this.gunOf(gunId);
    const wasWhole = gun.health > 0;
    gun.health = Math.max(0, gun.health - Math.round(damage));
    return wasWhole && gun.health === 0;
  }

  /** Gives back this share of the health of a gun, broken or not. */
  mend(gunId: number, share: number): void {
    const gun = this.gunOf(gunId);
    const { health } = GUN_TRAITS[gun.kind];
    gun.health = Math.min(health, gun.health + Math.round(health * share));
  }

  gunOf(gunId: number): FixedGun {
    const gun = this.#guns[gunId];
    if (gun === undefined) {
      throw new RangeError(`There is no gun ${gunId}.`);
    }
    return gun;
  }
}
