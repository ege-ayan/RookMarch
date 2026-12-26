import { CHUNK_COUNT } from "../world/dimensions.ts";
import { CHUNK_VOLUME } from "../world/voxel-world.ts";
import { type ByteReader, MalformedPacketError } from "./byte-reader.ts";
import type { ByteWriter } from "./byte-writer.ts";

/** Everything that a chunk has lost since the map was built, in runs as `VoxelWorld` gives them. */
export type ChunkDamage = { chunk: number; runs: readonly number[] };

export function chunkDamageBytes({ runs }: ChunkDamage): number {
  return 4 + runs.length * 2;
}

export function writeChunkDamage(writer: ByteWriter, { chunk, runs }: ChunkDamage): void {
  writer.uint16(chunk).uint16(runs.length);
  for (const run of runs) {
    writer.uint16(run);
  }
}

export function readChunkDamage(reader: ByteReader): ChunkDamage {
  const chunk = readChunkNumber(reader);
  const runs = Array.from({ length: reader.uint16() }, () => reader.uint16());
  if (runs.reduce((sum, run) => sum + run, 0) > CHUNK_VOLUME) {
    throw new MalformedPacketError("A chunk cannot lose more blocks than it has.");
  }
  return { chunk, runs };
}

export function readChunkNumber(reader: ByteReader): number {
  const chunk = reader.uint16();
  if (chunk >= CHUNK_COUNT) {
    throw new MalformedPacketError(`There is no chunk ${chunk}.`);
  }
  return chunk;
}
