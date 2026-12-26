import { buildChunkMesh, type ChunkMesh } from "./chunk-mesh.ts";

export type MeshRequest = { id: number; volume: Uint8Array<ArrayBuffer> };
export type MeshAnswer = { id: number; mesh: ChunkMesh };

self.addEventListener("message", ({ data }: MessageEvent<MeshRequest>) => {
  const mesh = buildChunkMesh(data.volume);
  const answer: MeshAnswer = { id: data.id, mesh };
  self.postMessage(answer, {
    transfer: [mesh.corners.buffer, mesh.surfaces.buffer, mesh.indices.buffer],
  });
});
