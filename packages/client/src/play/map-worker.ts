import type { MapId } from "@rookmarch/shared/maps/game-map";
import { mapOf } from "@rookmarch/shared/maps/maps";
import { buildStage } from "@rookmarch/shared/maps/stage";

/** The map to build, and all of its blocks as `VoxelWorld.save` packs them. */
export type MapRequest = MapId;
export type MapAnswer = Uint8Array<ArrayBuffer>;

self.addEventListener("message", ({ data }: MessageEvent<MapRequest>) => {
  const saved: MapAnswer = buildStage(mapOf(data)).world.save();
  self.postMessage(saved, { transfer: [saved.buffer] });
});
