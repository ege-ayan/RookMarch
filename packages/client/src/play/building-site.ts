import type { MapId } from "@rookmarch/shared/maps/game-map";
import { mapOf } from "@rookmarch/shared/maps/maps";
import { bareStage, type Stage } from "@rookmarch/shared/maps/stage";

import type { Paper } from "../map/paper.ts";
import type { MapAnswer, MapRequest } from "./map-worker.ts";

/** Builds one map away from the main thread, where it would stop everything for a second or more. */
export class BuildingSite {
  readonly id: MapId;
  /** Neither of them settles once the work was stopped. The paper comes a moment later. */
  readonly stage: Promise<Stage>;
  readonly paper: Promise<Paper>;
  readonly #worker: Worker;

  constructor(id: MapId) {
    this.id = id;
    this.#worker = new Worker(new URL("./map-worker.ts", import.meta.url), { type: "module" });
    const stage = Promise.withResolvers<Stage>();
    const paper = Promise.withResolvers<Paper>();
    this.stage = stage.promise;
    this.paper = paper.promise;
    this.#worker.addEventListener("message", ({ data }: MessageEvent<MapAnswer>) => {
      if ("saved" in data) {
        const built = bareStage(mapOf(id));
        built.world.load(data.saved);
        stage.resolve(built);
      } else {
        this.stop();
        paper.resolve(data.paper);
      }
    });
    this.#worker.addEventListener("error", (event) => {
      // An error in its code says more than this. Without its file there will be no map, see `public/start.js`.
      if (!(event instanceof ErrorEvent)) {
        window.dispatchEvent(new Event("rookmarch:missing"));
      }
    });
    const request: MapRequest = id;
    this.#worker.postMessage(request);
  }

  stop(): void {
    this.#worker.terminate();
  }
}
