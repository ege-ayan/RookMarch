import type { GameMap, MapId } from "@rookmarch/shared/maps/game-map";
import type { Stage } from "@rookmarch/shared/maps/stage";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { WorldView } from "../scene/world-view.ts";
import { BuildingSite } from "./building-site.ts";

/** What shows the map. */
type LandShow = Pick<WorldView, "prepare" | "enter">;

/** A map that is being built or waits to be entered. */
type Coming = { site: BuildingSite; stage: Promise<Stage> };

/** The map that is played on, and the next one while the result of a match is shown. */
export class Battlefield {
  /** Always the same object, whatever map it shows. */
  readonly world: VoxelWorld;
  #map: GameMap;
  #coming: Coming | null = null;
  /** The map that somebody waits for, as it is not built yet. */
  #awaited: MapId | null = null;

  constructor({ map, world }: Stage) {
    this.world = world;
    this.#map = map;
  }

  get stage(): Stage {
    return { map: this.#map, world: this.world };
  }

  get map(): GameMap {
    return this.#map;
  }

  get awaited(): MapId | null {
    return this.#awaited;
  }

  /** Builds a map in advance. */
  expect(id: MapId, view: LandShow): void {
    if (id !== this.#map.id) {
      void this.#build(id, view);
    }
  }

  /** Goes to a map as soon as it is built. Never settles when another one is asked for before that. */
  async enter(id: MapId, view: LandShow): Promise<void> {
    if (id === this.#map.id) {
      this.stayHere();
      return;
    }
    this.#awaited = id;
    const { map, world } = await this.#build(id, view);
    if (this.#coming === null) {
      // Somebody else has waited for the same map, and it is entered already.
      return;
    }
    this.#awaited = null;
    this.#coming = null;
    this.world.adopt(world);
    this.#map = map;
    view.enter(this.world);
  }

  /** Whoever waits for another map no longer does. */
  stayHere(): void {
    this.#awaited = null;
    this.#coming?.site.stop();
    this.#coming = null;
  }

  #build(id: MapId, view: LandShow): Promise<Stage> {
    if (this.#coming?.site.id !== id) {
      this.#coming?.site.stop();
      const site = new BuildingSite(id);
      const stage = site.stage.then((built) => {
        view.prepare(built);
        return built;
      });
      this.#coming = { site, stage };
    }
    return this.#coming.stage;
  }
}
