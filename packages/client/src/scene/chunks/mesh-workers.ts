import type { ChunkMesh } from "./chunk-mesh.ts";
import type { MeshAnswer, MeshRequest } from "./mesh-worker.ts";

/** More would wait for each other's results on the main thread. */
const MAX_WORKERS = 4;

/** Builds chunk meshes away from the main thread, so that frames keep coming. */
export class MeshWorkers {
  readonly #workers: readonly Worker[];
  readonly #waiting = new Map<number, (mesh: ChunkMesh) => void>();
  #lastId = 0;

  constructor() {
    // One core is left for the main thread.
    const count = Math.min(MAX_WORKERS, Math.max(1, navigator.hardwareConcurrency - 1));
    this.#workers = Array.from({ length: count }, () => {
      const worker = new Worker(new URL("./mesh-worker.ts", import.meta.url), { type: "module" });
      worker.addEventListener("message", ({ data }: MessageEvent<MeshAnswer>) => {
        this.#waiting.get(data.id)?.(data.mesh);
        this.#waiting.delete(data.id);
      });
      worker.addEventListener("error", (event) => {
        // An error in its code says more than this. Without its file there will be no world, see `public/start.js`.
        if (!(event instanceof ErrorEvent)) {
          window.dispatchEvent(new Event("rookmarch:missing"));
        }
      });
      return worker;
    });
  }

  /** Takes the volume over; it cannot be used afterwards. */
  build(volume: Uint8Array<ArrayBuffer>, onBuilt: (mesh: ChunkMesh) => void): void {
    this.#lastId += 1;
    this.#waiting.set(this.#lastId, onBuilt);
    const request: MeshRequest = { id: this.#lastId, volume };
    this.#workers[this.#lastId % this.#workers.length]?.postMessage(request, [volume.buffer]);
  }

  dispose(): void {
    this.#waiting.clear();
    for (const worker of this.#workers) {
      worker.terminate();
    }
  }
}
