import { FLAK } from "@rookmarch/shared/combat/arsenal";
import { type FirearmState, loaded } from "@rookmarch/shared/combat/firearm";
import { villageFlaks } from "@rookmarch/shared/maps/village";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { FlakPose } from "@rookmarch/shared/protocol/poses";
import { TEAMS } from "@rookmarch/shared/team";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

/** A gun against aircraft. Nothing destroys it, but its gunner stands in the open. */
export type Flak = { readonly id: number; readonly place: Position; gun: FirearmState; gunnerId: number | null };

/** All flak guns of a match. */
export class Battery {
  readonly #flaks: readonly Flak[];

  constructor(world: VoxelWorld) {
    const places = TEAMS.flatMap((team) => villageFlaks(world, team).places);
    this.#flaks = places.map((place, id) => ({ id, place, gun: loaded(FLAK), gunnerId: null }));
  }

  get poses(): FlakPose[] {
    return this.#flaks.map(({ id, place, gunnerId }) => ({ id, place, gunnerId }));
  }

  flakOf(flakId: number): Flak {
    const flak = this.#flaks[flakId];
    if (flak === undefined) {
      throw new RangeError(`There is no flak gun ${flakId}.`);
    }
    return flak;
  }
}
