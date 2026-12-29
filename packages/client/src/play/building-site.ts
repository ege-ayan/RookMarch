import type { MapId } from "@rookmarch/shared/maps/game-map";
import { mapOf } from "@rookmarch/shared/maps/maps";
import { bareStage, type Stage } from "@rookmarch/shared/maps/stage";

import type { MapAnswer, MapRequest } from "./map-worker.ts";

/** Builds one map away from the main thread, where it would stop everything for a second or more. */
export class BuildingSite {
  readonly id: MapId;
  /** Never settles once the work was stopped. */
  readonly stage: Promise<Stage>;
  readonly #worker: Worker;

  constructor(id: MapId) {
    this.id = id;
    this.#worker = new Worker(new URL("./map-worker.ts", import.meta.url), { type: "module" });
    const { promise, resolve } = Promise.withResolvers<Stage>();
    this.stage = promise;
    this.#worker.addEventListener("message", ({ data }: MessageEvent<MapAnswer>) => {
      this.stop();
      const stage = bareStage(mapOf(id));
      stage.world.load(data);
      resolve(stage);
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
