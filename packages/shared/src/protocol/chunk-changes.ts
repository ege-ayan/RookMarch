import { CHUNK_COUNT, WORLD_BLOCKS } from "../world/dimensions.ts";
import { Material } from "../world/material.ts";
import { CHUNK_VOLUME } from "../world/packed-chunk.ts";
import type { Block, BlockPlace, Change } from "../world/voxel-world.ts";
import { type ByteReader, MalformedPacketError } from "./byte-reader.ts";
import type { ByteWriter } from "./byte-writer.ts";
import { readMember } from "./quantities.ts";

/** Everything that has changed in a chunk since the map was built. */
export type ChunkChanges = { chunk: number; changes: readonly Change[] };

const MATERIALS: readonly Material[] = Object.values(Material);

export function chunkChangesBytes({ changes }: ChunkChanges): number {
  return 4 + changes.length * 5;
}

export function writeChunkChanges(writer: ByteWriter, { chunk, changes }: ChunkChanges): void {
  writer.uint16(chunk).uint16(changes.length);
  for (const { skipped, length, material } of changes) {
    writer.uint16(skipped).uint16(length).uint8(material);
  }
}

export function readChunkChanges(reader: ByteReader): ChunkChanges {
  const chunk = readChunkNumber(reader);
  const changes = Array.from({ length: reader.uint16() }, () => ({
    skipped: reader.uint16(),
    length: reader.uint16(),
    material: readMember(reader, MATERIALS),
  }));
  if (changes.reduce((sum, { skipped, length }) => sum + skipped + length, 0) > CHUNK_VOLUME) {
    throw new MalformedPacketError("No more blocks can change in a chunk than it has.");
  }
  return { chunk, changes };
}

export function readChunkNumber(reader: ByteReader): number {
  const chunk = reader.uint16();
  if (chunk >= CHUNK_COUNT) {
    throw new MalformedPacketError(`There is no chunk ${chunk}.`);
  }
  return chunk;
}

export const BLOCK_PLACE_BYTES = 5;
export const BLOCK_BYTES = BLOCK_PLACE_BYTES + 1;

export function writeBlock(writer: ByteWriter, { place, material }: Block): void {
  writeBlockPlace(writer, place);
  writer.uint8(material);
}

export function readBlock(reader: ByteReader): Block {
  return { place: readBlockPlace(reader), material: readMember(reader, MATERIALS) };
}

export function writeBlockPlace(writer: ByteWriter, [x, y, z]: BlockPlace): void {
  writer.uint16(x).uint8(y).uint16(z);
}

export function readBlockPlace(reader: ByteReader): BlockPlace {
  const [x, y, z] = [reader.uint16(), reader.uint8(), reader.uint16()];
  if (x >= WORLD_BLOCKS.x || y >= WORLD_BLOCKS.y || z >= WORLD_BLOCKS.z) {
    throw new MalformedPacketError("A block lies outside of the world.");
  }
  return [x, y, z];
}
