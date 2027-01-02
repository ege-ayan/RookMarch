import { ARSENAL } from "@rookmarch/shared/combat/arsenal";
import { type FirearmState, loaded } from "@rookmarch/shared/combat/firearm";
import { floorNear } from "@rookmarch/shared/last-stand/placing";
import type { FlatPlace, VehicleSite } from "@rookmarch/shared/maps/game-map";
import { groundedAt, gunSites, type Stage } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { GunPose } from "@rookmarch/shared/protocol/poses";
import type { Team } from "@rookmarch/shared/team";
import { GUN_TRAITS, type GunKind } from "@rookmarch/shared/vehicles/fixed-gun";

/** A gun that stands where it is. Once it is broken it stays so until somebody repairs it. */
export type FixedGun = Omit<VehicleSite<GunKind>, "place" | "team"> & {
  readonly id: number;
  place: Position;
  gun: FirearmState;
  gunnerId: number | null;
  health: number;
};

/** Their ids are sent as a byte. */
const MOST_GUNS = 0x1_00;

/** All fixed guns of a match. */
export class Battery {
  readonly #stage: Stage;
  readonly #guns: Map<number, FixedGun>;
  #lastId = MOST_GUNS;

  constructor(stage: Stage) {
    this.#stage = stage;
    this.#guns = new Map(gunSites(stage).map((site, id) => [id, newGun(id, site)]));
  }

  get poses(): GunPose[] {
    return Array.from(this.#guns.values(), ({ gun: _, ...pose }) => pose);
  }

  /** Puts up one that does not belong to the map. Returns its id. */
  setUp(kind: GunKind, make: Team, { place, yaw }: { place: Position; yaw: number }): number {
    const first = this.#stage.map.guns.length;
    // Each time the next one. A shot at what the shooter saw would otherwise hit this gun for one taken down just now.
    do {
      this.#lastId = this.#lastId + 1 < MOST_GUNS ? this.#lastId + 1 : first;
    } while (this.#guns.has(this.#lastId));
    const id = this.#lastId;
    this.#guns.set(id, newGun(id, { kind, make, yaw, place }));
    return id;
  }

  has(gunId: number): boolean {
    return this.#guns.has(gunId);
  }

  takeDown(gunId: number): void {
    this.#guns.delete(gunId);
  }

  /** Puts every gun on the ground as it is now. */
  settle(): void {
    const { world } = this.#stage;
    for (const gun of this.#guns.values()) {
      const at: FlatPlace = [gun.place[0], gun.place[2]];
      // One that somebody has set up may stand on a floor high above the ground.
      const floor = gun.id < this.#stage.map.guns.length ? null : floorNear(world, at, gun.place[1]);
      gun.place = floor ?? groundedAt(world, at);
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
    const gun = this.#guns.get(gunId);
    if (gun === undefined) {
      throw new RangeError(`There is no gun ${gunId}.`);
    }
    return gun;
  }
}

function newGun(id: number, { kind, make, place, yaw }: VehicleSite<GunKind>): FixedGun {
  const { weapon, health } = GUN_TRAITS[kind];
  return { id, kind, make, place, yaw, gun: loaded(ARSENAL[weapon]), gunnerId: null, health };
}
