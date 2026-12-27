import type { GameMap, MapId } from "@rookmarch/shared/maps/game-map";
import { mapOf } from "@rookmarch/shared/maps/maps";
import { buildStage, type Stage } from "@rookmarch/shared/maps/stage";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { WorldView } from "../scene/world-view.ts";

/** The map that is played on, and the next one while the result of a match is shown. */
export class Battlefield {
  /** Always the same object, whatever map it shows. */
  readonly world: VoxelWorld;
  #map: GameMap;
  #coming: Stage | null = null;

  constructor(first: MapId) {
    const { map, world } = buildStage(mapOf(first));
    this.world = world;
    this.#map = map;
  }

  get stage(): Stage {
    return { map: this.#map, world: this.world };
  }

  get map(): GameMap {
    return this.#map;
  }

  /** Builds a map in advance, which takes a moment. */
  expect(id: MapId, view: WorldView): void {
    if (id !== this.#map.id && id !== this.#coming?.map.id) {
      this.#coming = buildStage(mapOf(id));
      view.prepare(this.#coming);
    }
  }

  /** Goes to a map. True when it is another one than before. */
  enter(id: MapId, view: WorldView): boolean {
    if (id === this.#map.id) {
      return false;
    }
    this.expect(id, view);
    if (this.#coming !== null) {
      this.world.adopt(this.#coming.world);
      this.#map = this.#coming.map;
      this.#coming = null;
      view.enter(this.world);
    }
    return true;
  }
}
