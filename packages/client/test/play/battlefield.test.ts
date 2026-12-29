import { MapId } from "@rookmarch/shared/maps/game-map";
import { mapOf } from "@rookmarch/shared/maps/maps";
import { bareStage } from "@rookmarch/shared/maps/stage";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Battlefield } from "#/play/battlefield.ts";
import { BuildingSite } from "#/play/building-site.ts";
import type { MapAnswer } from "#/play/map-worker.ts";

/** Builds nothing until it is told to, and then a map without anything on it. */
class SlowWorker extends EventTarget {
  static all: SlowWorker[] = [];
  asked: MapId | null = null;
  isStopped = false;

  constructor() {
    super();
    SlowWorker.all.push(this);
  }

  postMessage(id: MapId): void {
    this.asked = id;
  }

  terminate(): void {
    this.isStopped = true;
  }

  finish(): void {
    if (this.asked !== null && !this.isStopped) {
      this.#answer({ saved: bareStage(mapOf(this.asked)).world.save() });
    }
  }

  draw(): void {
    if (!this.isStopped) {
      this.#answer({ paper: { terrain: new Uint8ClampedArray(4), around: new Uint8ClampedArray(4) } });
    }
  }

  #answer(data: MapAnswer): void {
    this.dispatchEvent(new MessageEvent("message", { data }));
  }
}

const view = { prepare: vi.fn(), enter: vi.fn() };
let battlefield: Battlefield;

beforeEach(() => {
  SlowWorker.all = [];
  vi.clearAllMocks();
  vi.stubGlobal("Worker", SlowWorker);
  battlefield = new Battlefield(bareStage(mapOf(MapId.mortain)), new BuildingSite(MapId.mortain));
  SlowWorker.all = [];
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Lets every worker that is left finish, and all who wait for them go on. */
async function finishAll(): Promise<void> {
  for (const worker of SlowWorker.all) {
    worker.finish();
  }
  await new Promise((resolve) => {
    setTimeout(resolve);
  });
}

describe("going to another map", () => {
  it("stays where it is until that map is built", async () => {
    const arrival = battlefield.enter(MapId.berlin, view);
    expect(battlefield.map.id).toBe(MapId.mortain);
    expect(battlefield.awaited).toBe(MapId.berlin);
    await finishAll();
    await arrival;
    expect(battlefield.map.id).toBe(MapId.berlin);
    expect(battlefield.awaited).toBeNull();
    expect(view.enter).toHaveBeenCalledExactlyOnceWith(battlefield.world);
  });

  it("uses what was built in advance", async () => {
    battlefield.expect(MapId.berlin, view);
    await finishAll();
    expect(view.prepare).toHaveBeenCalledOnce();
    expect(battlefield.map.id).toBe(MapId.mortain);
    await battlefield.enter(MapId.berlin, view);
    expect(battlefield.map.id).toBe(MapId.berlin);
    expect(SlowWorker.all).toHaveLength(1);
  });

  it("happens once for all who ask for the same map", async () => {
    const arrivals = [battlefield.enter(MapId.berlin, view), battlefield.enter(MapId.berlin, view)];
    await finishAll();
    await Promise.all(arrivals);
    expect(view.enter).toHaveBeenCalledOnce();
  });

  it("still brings the paper of the map when the next one is built already", async () => {
    const arrival = battlefield.enter(MapId.berlin, view);
    await finishAll();
    await arrival;
    battlefield.expect(MapId.trieste, view);
    SlowWorker.all[0]?.draw();
    await expect(battlefield.paper).resolves.toHaveProperty("terrain");
  });

  it("leads to the map that was asked for last", async () => {
    void battlefield.enter(MapId.berlin, view);
    void battlefield.enter(MapId.trieste, view);
    await finishAll();
    expect(battlefield.map.id).toBe(MapId.trieste);
  });

  it("does not happen any more once somebody wants to stay", async () => {
    void battlefield.enter(MapId.berlin, view);
    await battlefield.enter(MapId.mortain, view);
    await finishAll();
    expect(battlefield.map.id).toBe(MapId.mortain);
    expect(battlefield.awaited).toBeNull();
  });
});
