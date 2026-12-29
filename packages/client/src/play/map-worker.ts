import type { MapId } from "@rookmarch/shared/maps/game-map";
import { mapOf } from "@rookmarch/shared/maps/maps";
import { buildStage } from "@rookmarch/shared/maps/stage";

import { type Paper, paperOf } from "../map/paper.ts";

export type MapRequest = MapId;
/** First all blocks of the map as `VoxelWorld.save` packs them, and then what it looks like on paper. */
export type MapAnswer = { saved: Uint8Array<ArrayBuffer> } | { paper: Paper };

self.addEventListener("message", ({ data }: MessageEvent<MapRequest>) => {
  const { world } = buildStage(mapOf(data));
  const saved = world.save();
  answer({ saved }, [saved.buffer]);
  const paper = paperOf(world);
  answer({ paper }, [paper.terrain.buffer, paper.around.buffer]);
});

function answer(message: MapAnswer, transfer: ArrayBuffer[]): void {
  self.postMessage(message, { transfer });
}
