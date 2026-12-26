import { CHUNK_BLOCKS, WORLD_BLOCKS, WORLD_CHUNKS } from "./dimensions.ts";
import { Material } from "./material.ts";

/** One value for a chunk of a single material, else a byte per block. */
type Chunk = Material | Uint8Array;

/** Opposite corners of a box of blocks: `from` is inside it, `to` is just outside. */
export type BlockBox = {
  from: readonly [x: number, y: number, z: number];
  to: readonly [x: number, y: number, z: number];
};

const CHUNK_VOLUME = CHUNK_BLOCKS ** 3;
const MATERIALS: readonly Material[] = Object.values(Material);

/** Every block of the map, by block coordinates. Starts as nothing but air. */
export class VoxelWorld {
  readonly #chunks: Chunk[] = Array.from(
    { length: WORLD_CHUNKS.x * WORLD_CHUNKS.y * WORLD_CHUNKS.z },
    () => Material.air,
  );

  /** Above the world is air; beneath and around it is core of any height, which nobody passes. */
  materialAt(x: number, y: number, z: number): Material {
    if (x < 0 || y < 0 || z < 0 || x >= WORLD_BLOCKS.x || z >= WORLD_BLOCKS.z) {
      return Material.core;
    }
    if (y >= WORLD_BLOCKS.y) {
      return Material.air;
    }
    const chunk = this.#chunks[chunkIndex(x >> 5, y >> 5, z >> 5)];
    const value = chunk instanceof Uint8Array ? chunk[blockIndex(x & 31, y & 31, z & 31)] : chunk;
    return MATERIALS[value ?? Material.core] ?? Material.core;
  }

  isSolidAt(x: number, y: number, z: number): boolean {
    return this.materialAt(x, y, z) !== Material.air;
  }

  /** How many blocks high the column at a place is, up to its highest block. */
  topAt(x: number, z: number): number {
    let y: number = WORLD_BLOCKS.y;
    while (y > 0) {
      const chunkFloor = ((y - 1) >> 5) << 5;
      if (this.uniformMaterial(x >> 5, chunkFloor >> 5, z >> 5) === Material.air) {
        y = chunkFloor;
      } else if (this.isSolidAt(x, y - 1, z)) {
        return y;
      } else {
        y -= 1;
      }
    }
    return 0;
  }

  /** The material of a chunk that has only one, or null. */
  uniformMaterial(chunkX: number, chunkY: number, chunkZ: number): Material | null {
    const chunk = this.#chunks[chunkIndex(chunkX, chunkY, chunkZ)];
    return chunk === undefined || chunk instanceof Uint8Array ? null : chunk;
  }

  /** Fills a box with one material. What lies outside the world is left out. */
  fill({ from, to }: BlockBox, material: Material): void {
    const [fromX, fromY, fromZ] = [Math.max(from[0], 0), Math.max(from[1], 0), Math.max(from[2], 0)];
    const toX = Math.min(to[0], WORLD_BLOCKS.x);
    const toY = Math.min(to[1], WORLD_BLOCKS.y);
    const toZ = Math.min(to[2], WORLD_BLOCKS.z);
    for (let y = fromY; y < toY; y = nextChunk(y)) {
      for (let z = fromZ; z < toZ; z = nextChunk(z)) {
        for (let x = fromX; x < toX; x = nextChunk(x)) {
          this.#fillInChunk([x, y, z], [toX, toY, toZ], material);
        }
      }
    }
  }

  /** Fills the part of a box that lies in the chunk of its `from` corner. */
  #fillInChunk(from: BlockBox["from"], to: BlockBox["to"], material: Material): void {
    const [x, y, z] = from;
    const endX = Math.min(to[0], nextChunk(x));
    const endY = Math.min(to[1], nextChunk(y));
    const endZ = Math.min(to[2], nextChunk(z));
    const index = chunkIndex(x >> 5, y >> 5, z >> 5);
    if ((endX - x) * (endY - y) * (endZ - z) === CHUNK_VOLUME) {
      this.#chunks[index] = material;
      return;
    }
    const blocks = this.#blocksOf(index);
    for (let blockY = y; blockY < endY; blockY += 1) {
      for (let blockZ = z; blockZ < endZ; blockZ += 1) {
        const row = blockIndex(x & 31, blockY & 31, blockZ & 31);
        blocks.fill(material, row, row + endX - x);
      }
    }
  }

  #blocksOf(index: number): Uint8Array {
    const chunk = this.#chunks[index];
    if (chunk instanceof Uint8Array) {
      return chunk;
    }
    const blocks = new Uint8Array(CHUNK_VOLUME).fill(chunk ?? Material.air);
    this.#chunks[index] = blocks;
    return blocks;
  }
}

function chunkIndex(chunkX: number, chunkY: number, chunkZ: number): number {
  return chunkX + (chunkZ + chunkY * WORLD_CHUNKS.z) * WORLD_CHUNKS.x;
}

function blockIndex(x: number, y: number, z: number): number {
  return x + (z + y * CHUNK_BLOCKS) * CHUNK_BLOCKS;
}

/** Where the chunk after the one that holds this block begins. */
function nextChunk(block: number): number {
  return (Math.floor(block / CHUNK_BLOCKS) + 1) * CHUNK_BLOCKS;
}
