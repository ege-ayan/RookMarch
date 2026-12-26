import { type FirearmState, loaded } from "@rookmarch/shared/combat/firearm";
import { FLAK } from "@rookmarch/shared/combat/mounted-arms";
import { villageFlaks } from "@rookmarch/shared/maps/village";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { FlakPose } from "@rookmarch/shared/protocol/poses";
import { TEAMS } from "@rookmarch/shared/team";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

/** A gun against aircraft. Nothing destroys it, but its gunner stands in the open. */
export type Flak = { readonly id: number; place: Position; gun: FirearmState; gunnerId: number | null };

/** All flak guns of a match. */
export class Battery {
  readonly #world: VoxelWorld;
  readonly #flaks: readonly Flak[];

  constructor(world: VoxelWorld) {
    this.#world = world;
    this.#flaks = placesIn(world).map((place, id) => ({ id, place, gun: loaded(FLAK), gunnerId: null }));
  }

  get poses(): FlakPose[] {
    return this.#flaks.map(({ id, place, gunnerId }) => ({ id, place, gunnerId }));
  }

  /** Puts every gun on the ground as it is now. */
  settle(): void {
    for (const [id, place] of placesIn(this.#world).entries()) {
      this.flakOf(id).place = place;
    }
  }

  flakOf(flakId: number): Flak {
    const flak = this.#flaks[flakId];
    if (flak === undefined) {
      throw new RangeError(`There is no flak gun ${flakId}.`);
    }
    return flak;
  }
}

function placesIn(world: VoxelWorld): Position[] {
  return TEAMS.flatMap((team) => villageFlaks(world, team).places);
}
