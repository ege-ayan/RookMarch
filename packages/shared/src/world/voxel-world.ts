import type { Ladder } from "../movement/ladders.ts";
import { CHUNK_BLOCKS, CHUNK_COUNT, chunkNumber, WORLD_BLOCKS } from "./dimensions.ts";
import { Material } from "./material.ts";

/** One value for a chunk of a single material, else a byte per block. */
type Chunk = Material | Uint8Array;

/** Opposite corners of a box of blocks: `from` is inside it, `to` is just outside. */
export type BlockBox = {
  from: readonly [x: number, y: number, z: number];
  to: readonly [x: number, y: number, z: number];
};

export type BlockPlace = readonly [x: number, y: number, z: number];

export type Block = { place: BlockPlace; material: Material };

/** So many blocks of a chunk in a row are of a material that they were not built of, after others that are. */
export type Change = { skipped: number; length: number; material: Material };

export const CHUNK_VOLUME = CHUNK_BLOCKS ** 3;
const MATERIALS: readonly Material[] = Object.values(Material);

/** How many blocks of ground lie at a place before anything was dug or built, also beyond the world. */
export type GroundHeight = (x: number, z: number) => number;

/** Every block of the map, by block coordinates. Starts as nothing but air. */
export class VoxelWorld {
  readonly #chunks: Chunk[] = Array.from({ length: CHUNK_COUNT }, () => Material.air);
  /** How the chunks that have changed since were built. Other worlds may share these, so they never change. */
  readonly #intact = new Map<number, Chunk>();
  #isShared = false;
  #ladders: readonly Ladder[] = [];
  #ground: GroundHeight;
  /** What `#ground` says of each column of the world, 0 until it was asked. Hills take long to work out. */
  #heights = new Uint8Array(WORLD_BLOCKS.x * WORLD_BLOCKS.z);
  #isWooded: boolean;
  #surface: Material;

  constructor(ground: GroundHeight = () => 0, isWooded = true, surface: Material = Material.grass) {
    this.#ground = ground;
    this.#isWooded = isWooded;
    this.#surface = surface;
  }

  /** Whether trees grow on the land around it. */
  get isWooded(): boolean {
    return this.#isWooded;
  }

  /** What covers the land around it, where no trees grow. */
  get surface(): Material {
    return this.#surface;
  }

  groundAt(x: number, z: number): number {
    if (!(isColumn(x, WORLD_BLOCKS.x) && isColumn(z, WORLD_BLOCKS.z))) {
      return this.#ground(x, z);
    }
    const column = x + z * WORLD_BLOCKS.x;
    const known = this.#heights[column] ?? 0;
    if (known > 0) {
      return known;
    }
    const height = this.#ground(x, z);
    this.#heights[column] = height;
    return height;
  }

  /** On its walls. A ladder has no blocks of its own and lasts as long as its wall. */
  get ladders(): readonly Ladder[] {
    return this.#ladders;
  }

  addLadder(ladder: Ladder): void {
    this.#ladders = [...this.#ladders, ladder];
  }

  /** The same world as it was built, at next to no cost. From then on neither of the two can be filled. */
  copy(): VoxelWorld {
    const copy = new VoxelWorld();
    copy.adopt(this);
    return copy;
  }

  /** Becomes what another world was built as, and no longer what it was itself. Neither can be filled from then on. */
  adopt(other: VoxelWorld): void {
    for (const [index, chunk] of other.#chunks.entries()) {
      this.#chunks[index] = other.#intact.get(index) ?? chunk;
    }
    this.#intact.clear();
    this.#ladders = other.#ladders;
    this.#ground = other.#ground;
    this.#heights = other.#heights;
    this.#isWooded = other.#isWooded;
    this.#surface = other.#surface;
    this.#isShared = true;
    other.#isShared = true;
  }

  /** Above the world is air; beneath and around it is core of any height, which nobody passes. */
  materialAt(x: number, y: number, z: number): Material {
    if (x < 0 || y < 0 || z < 0 || x >= WORLD_BLOCKS.x || z >= WORLD_BLOCKS.z) {
      return Material.core;
    }
    if (y >= WORLD_BLOCKS.y) {
      return Material.air;
    }
    const chunk = this.#chunks[chunkNumber([x >> 5, y >> 5, z >> 5])];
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
    const chunk = this.#chunks[chunkNumber([chunkX, chunkY, chunkZ])];
    return chunk === undefined || chunk instanceof Uint8Array ? null : chunk;
  }

  /** Fills a box with one material. What lies outside the world is left out. */
  fill({ from, to }: BlockBox, material: Material): void {
    if (this.#isShared) {
      throw new Error("A world that shares its blocks with a copy cannot be filled.");
    }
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

  /** Changes a block that lies within the world until `repair`. */
  setBlock({ place: [x, y, z], material }: Block): void {
    const chunk = chunkNumber([x >> 5, y >> 5, z >> 5]);
    this.#remember(chunk);
    this.#blocksOf(chunk)[blockIndex(x & 31, y & 31, z & 31)] = material;
  }

  /** The numbers of the chunks that were changed since they were built, in the order in which they first were. */
  get changedChunks(): number[] {
    return Array.from(this.#intact.keys());
  }

  /** How a chunk differs from how it was built. Empty for one that does not. */
  changesTo(chunk: number): Change[] {
    const intact = this.#intact.get(chunk);
    if (intact === undefined) {
      return [];
    }
    const blocks = this.#blocksOf(chunk);
    const changes: Change[] = [];
    let end = 0;
    let index = 0;
    while (index < CHUNK_VOLUME) {
      const value = blocks[index];
      const start = index;
      while (index < CHUNK_VOLUME && blocks[index] === value && value !== blockIn(intact, index)) {
        index += 1;
      }
      if (index > start) {
        changes.push({ skipped: start - end, length: index - start, material: MATERIALS[value ?? 0] ?? Material.air });
        end = index;
      } else {
        index += 1;
      }
    }
    return changes;
  }

  /** Makes a chunk as it was built but for these changes, whatever happened to it here. */
  setChanges(chunk: number, changes: readonly Change[]): void {
    this.#restore(chunk);
    if (changes.length === 0) {
      return;
    }
    this.#remember(chunk);
    const blocks = this.#blocksOf(chunk);
    let index = 0;
    for (const { skipped, length, material } of changes) {
      index += skipped + length;
      blocks.fill(material, index - length, index);
    }
  }

  /** The same for two chunks only if every block of them is, as good as certainly. */
  checksum(chunk: number): number {
    const blocks = this.#chunks[chunk] ?? Material.air;
    let sum = 0x81_1c_9d_c5;
    for (let index = 0; index < CHUNK_VOLUME; index += 1) {
      sum = Math.imul(sum ^ blockIn(blocks, index), 0x01_00_01_93);
    }
    return sum >>> 0;
  }

  /** Makes every block what it was built as. Returns the chunks that were changed. */
  repair(): number[] {
    const changed = this.changedChunks;
    for (const chunk of changed) {
      this.#restore(chunk);
    }
    return changed;
  }

  #remember(chunk: number): void {
    if (!this.#intact.has(chunk)) {
      const blocks = this.#chunks[chunk] ?? Material.air;
      this.#intact.set(chunk, blocks);
      this.#chunks[chunk] = blocks instanceof Uint8Array ? blocks.slice() : blocks;
    }
  }

  #restore(chunk: number): void {
    const intact = this.#intact.get(chunk);
    if (intact !== undefined) {
      this.#chunks[chunk] = intact;
      this.#intact.delete(chunk);
    }
  }

  /** Fills the part of a box that lies in the chunk of its `from` corner. */
  #fillInChunk(from: BlockBox["from"], to: BlockBox["to"], material: Material): void {
    const [x, y, z] = from;
    const endX = Math.min(to[0], nextChunk(x));
    const endY = Math.min(to[1], nextChunk(y));
    const endZ = Math.min(to[2], nextChunk(z));
    const index = chunkNumber([x >> 5, y >> 5, z >> 5]);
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

function isColumn(place: number, end: number): boolean {
  return Number.isInteger(place) && place >= 0 && place < end;
}

function blockIn(chunk: Chunk, index: number): number {
  return chunk instanceof Uint8Array ? (chunk[index] ?? Material.air) : chunk;
}

function blockIndex(x: number, y: number, z: number): number {
  return x + (z + y * CHUNK_BLOCKS) * CHUNK_BLOCKS;
}

/** Where the chunk after the one that holds this block begins. */
function nextChunk(block: number): number {
  return (Math.floor(block / CHUNK_BLOCKS) + 1) * CHUNK_BLOCKS;
}
