import type { Ladder } from "../movement/ladders.ts";
import { loadLadders, saveLadders } from "../movement/saved-ladders.ts";
import { CHUNK_BLOCKS, CHUNK_COUNT, chunkNumber, chunkPlaceOf, WORLD_BLOCKS, WORLD_CHUNKS } from "./dimensions.ts";
import { Material } from "./material.ts";
import { CHUNK_VOLUME, isUniform, PackedChunk } from "./packed-chunk.ts";
import { joined, parted } from "./parts.ts";

/** One value for a chunk of a single material, a byte per block while it changes, and else as little as possible. */
type Chunk = Material | Uint8Array | PackedChunk;

/** Stands for the material of a saved chunk that has several. */
const MIXED = 0xff;

/** So many chunks may lie open while a map is built: 16 MB of them. */
const MOST_OPEN = 512;

/** Opposite corners of a box of blocks: `from` is inside it, `to` is just outside. */
export type BlockBox = {
  from: readonly [x: number, y: number, z: number];
  to: readonly [x: number, y: number, z: number];
};

export type BlockPlace = readonly [x: number, y: number, z: number];

export type Block = { place: BlockPlace; material: Material };

/** So many blocks of a chunk in a row are of a material that they were not built of, after others that are. */
export type Change = { skipped: number; length: number; material: Material };

// Looked up once, as blocks are asked for more often than anything else.
const { x: WIDTH, y: HEIGHT, z: DEPTH } = WORLD_BLOCKS;
const { x: CHUNKS_WIDE, z: CHUNKS_DEEP } = WORLD_CHUNKS;
const { air: AIR, core: CORE } = Material;

const MATERIALS: readonly Material[] = Object.values(Material);

/** How many blocks of ground lie at a place before anything was dug or built, also beyond the world. */
export type GroundHeight = (x: number, z: number) => number;

/** Every block of the map, by block coordinates. Starts as nothing but air. */
export class VoxelWorld {
  readonly #chunks: Chunk[] = Array.from({ length: CHUNK_COUNT }, () => Material.air);
  /** How the chunks that have changed since were built. Other worlds may share these, so they never change. */
  readonly #intact = new Map<number, Chunk>();
  /** Those with a byte per block. */
  readonly #open = new Set<number>();
  #isShared = false;
  #ladders: readonly Ladder[] = [];
  #ground: GroundHeight;
  /** What `#ground` says of each column of the world, 0 until it was asked. Hills take long to work out. */
  #heights: Uint8Array = new Uint8Array(WORLD_BLOCKS.x * WORLD_BLOCKS.z);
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
    this.pack();
    const copy = new VoxelWorld();
    copy.adopt(this);
    return copy;
  }

  /** Becomes what another world was built as, and no longer what it was itself. Neither can be filled from then on. */
  adopt(other: VoxelWorld): void {
    this.#open.clear();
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

  /** All that was built, for a file. What the world is like beyond its blocks is not in it. */
  save(): Uint8Array<ArrayBuffer> {
    if (this.#intact.size > 0) {
      throw new Error("Only a world in which nothing has changed can be saved.");
    }
    this.pack();
    // The material of each chunk. Those that have several follow in the same order, in three parts each.
    const only = new Uint8Array(CHUNK_COUNT).fill(MIXED);
    const mixed: Uint8Array[] = [];
    for (const [number, chunk] of this.#chunks.entries()) {
      if (chunk instanceof PackedChunk) {
        mixed.push(...chunk.parts);
      } else if (typeof chunk === "number") {
        only[number] = chunk;
      }
    }
    return joined([only, this.#heights, saveLadders(this.#ladders), ...mixed]);
  }

  /** Becomes what `save` has kept of a world with the same ground. */
  load(bytes: Uint8Array): void {
    const [only, heights, ladders, ...mixed] = parted(bytes);
    if (only?.length !== CHUNK_COUNT || heights?.length !== this.#heights.length || ladders === undefined) {
      throw new RangeError("This is no saved world.");
    }
    let next = 0;
    for (const [number, material] of only.entries()) {
      const [layers, palette, blocks] = mixed.slice(next, next + 3);
      if (material !== MIXED) {
        this.#chunks[number] = MATERIALS[material] ?? Material.air;
      } else if (layers !== undefined && palette !== undefined && blocks !== undefined) {
        this.#chunks[number] = PackedChunk.from([layers, palette, blocks]);
        next += 3;
      }
    }
    this.#heights = heights;
    this.#ladders = loadLadders(ladders);
  }

  /** Gives back the memory that is only needed to change blocks. */
  pack(): void {
    for (const index of this.#open) {
      const chunk = this.#chunks[index];
      if (chunk instanceof Uint8Array && !this.#intact.has(index)) {
        this.#chunks[index] = packed(chunk);
        this.#open.delete(index);
      }
    }
  }

  /** How many bytes all of its blocks take. */
  get bytes(): number {
    return this.#chunks.reduce<number>((total, chunk) => {
      if (chunk instanceof PackedChunk) {
        return total + chunk.bytes;
      }
      return total + (chunk instanceof Uint8Array ? CHUNK_VOLUME : 0);
    }, 0);
  }

  /** Above the world is air; beneath and around it is core of any height, which nobody passes. */
  materialAt(x: number, y: number, z: number): Material {
    if (x < 0 || y < 0 || z < 0 || x >= WIDTH || z >= DEPTH) {
      return CORE;
    }
    if (y >= HEIGHT) {
      return AIR;
    }
    // Asked more often than anything else, so without an array for the place of the chunk.
    const chunk = this.#chunks[(x >> 5) + ((z >> 5) + (y >> 5) * CHUNKS_DEEP) * CHUNKS_WIDE];
    if (chunk === undefined || typeof chunk === "number") {
      return chunk ?? CORE;
    }
    return blockIn(chunk, blockIndex(x & 31, y & 31, z & 31));
  }

  isSolidAt(x: number, y: number, z: number): boolean {
    return this.materialAt(x, y, z) !== Material.air;
  }

  /** How many blocks high the column at a place is, up to its highest block. */
  topAt(x: number, z: number, below: number = WORLD_BLOCKS.y): number {
    let y = below;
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

  /** What `topAt` says of every column, row by row, for a fraction of what it takes to ask for them one by one. */
  tops(): Uint8Array<ArrayBuffer> {
    const tops = new Uint8Array(WIDTH * DEPTH);
    for (let number = 0; number < CHUNKS_WIDE * CHUNKS_DEEP; number += 1) {
      // From the top down until every column has its highest block. What lies below is most of the world.
      let open = CHUNK_BLOCKS ** 2;
      for (let y = HEIGHT - 1; y >= 0 && open > 0; y -= 1) {
        const chunk = this.#chunks[number + (y >> 5) * CHUNKS_WIDE * CHUNKS_DEEP] ?? AIR;
        const only = chunk instanceof PackedChunk ? chunk.layerMaterial(y & 31) : chunk;
        if (only !== AIR) {
          open -= raise(tops, { chunk, number, y });
        }
      }
    }
    return tops;
  }

  /** The material of a chunk that has only one, or null. */
  uniformMaterial(chunkX: number, chunkY: number, chunkZ: number): Material | null {
    const chunk = this.#chunks[chunkNumber([chunkX, chunkY, chunkZ])];
    return typeof chunk === "number" ? chunk : null;
  }

  /** Where all blocks of a material are, one that few chunks have. */
  placesOf(material: Material): BlockPlace[] {
    const places: BlockPlace[] = [];
    for (const [number, chunk] of this.#chunks.entries()) {
      if (chunk instanceof PackedChunk ? chunk.mayHave(material) : chunk === material || chunk instanceof Uint8Array) {
        const [chunkX, chunkY, chunkZ] = chunkPlaceOf(number);
        for (let index = 0; index < CHUNK_VOLUME; index += 1) {
          if (blockIn(chunk, index) === material) {
            places.push([
              (chunkX << 5) + (index & 31),
              (chunkY << 5) + (index >> 10),
              (chunkZ << 5) + ((index >> 5) & 31),
            ]);
          }
        }
      }
    }
    return places;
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

  /** Fills everything from a height that ends a chunk up to the ground, much faster than column by column. */
  layGround(from: number, surfaceAt: (x: number, z: number) => Material, below: Material): void {
    for (let chunk = chunkNumber([0, from >> 5, 0]); chunk < CHUNK_COUNT; chunk += 1) {
      const [chunkX, chunkY, chunkZ] = chunkPlaceOf(chunk);
      const [startX, startY, startZ] = [chunkX << 5, chunkY << 5, chunkZ << 5];
      const common = this.#commonGround(startX, startZ, startY);
      const blocks = new Uint8Array(CHUNK_VOLUME).fill(below, 0, common << 10);
      for (let column = 0; column < CHUNK_BLOCKS ** 2; column += 1) {
        const [x, z] = [startX + (column & 31), startZ + (column >> 5)];
        const height = this.groundAt(x, z) - startY;
        for (let y = common; y < Math.min(height - 1, CHUNK_BLOCKS); y += 1) {
          blocks[column + (y << 10)] = below;
        }
        if (height > 0 && height <= CHUNK_BLOCKS) {
          blocks[column + ((height - 1) << 10)] = surfaceAt(x, z);
        }
      }
      this.#chunks[chunk] = packed(blocks);
      this.#open.delete(chunk);
    }
  }

  /** How many layers of a chunk lie below the surface of all of its columns. */
  #commonGround(startX: number, startZ: number, startY: number): number {
    let common = CHUNK_BLOCKS;
    for (let column = 0; column < CHUNK_BLOCKS ** 2 && common > 0; column += 1) {
      common = Math.min(common, this.groundAt(startX + (column & 31), startZ + (column >> 5)) - startY - 1);
    }
    return Math.max(0, common);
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
    let sum = 0x81_1c_9d_c5;
    for (const material of bytesOf(this.#chunks[chunk] ?? Material.air)) {
      sum = Math.imul(sum ^ material, 0x01_00_01_93);
    }
    return sum >>> 0;
  }

  /** What was built where there is nothing any more. */
  get lostBlocks(): Block[] {
    return Array.from(this.#intact).flatMap(([number, intact]) => {
      const [now, [chunkX, chunkY, chunkZ]] = [this.#blocksOf(number), chunkPlaceOf(number)];
      const lost: Block[] = [];
      for (let index = 0; index < CHUNK_VOLUME; index += 1) {
        const material = now[index] === Material.air ? blockIn(intact, index) : Material.air;
        if (material !== Material.air) {
          const [x, y, z] = [index & 31, index >> 10, (index >> 5) & 31];
          lost.push({ place: [(chunkX << 5) + x, (chunkY << 5) + y, (chunkZ << 5) + z], material });
        }
      }
      return lost;
    });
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
      if (blocks instanceof Uint8Array) {
        this.#chunks[chunk] = blocks.slice();
      }
    }
  }

  #restore(chunk: number): void {
    const intact = this.#intact.get(chunk);
    if (intact !== undefined) {
      this.#chunks[chunk] = intact;
      this.#intact.delete(chunk);
      this.#open.delete(chunk);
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
      this.#open.delete(index);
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
    if (this.#open.size >= MOST_OPEN) {
      this.pack();
    }
    const blocks = bytesOf(chunk ?? Material.air);
    this.#chunks[index] = blocks;
    this.#open.add(index);
    return blocks;
  }
}

type Layer = { chunk: Chunk; number: number; y: number };

/** Notes a height for those columns of a chunk that have a block there and none above. Returns how many these are. */
function raise(tops: Uint8Array, { chunk, number, y }: Layer): number {
  const corner = ((number % CHUNKS_WIDE) << 5) + (Math.floor(number / CHUNKS_WIDE) << 5) * WIDTH;
  let count = 0;
  for (let column = 0; column < CHUNK_BLOCKS ** 2; column += 1) {
    const place = corner + (column & 31) + (column >> 5) * WIDTH;
    if (tops[place] === 0 && blockIn(chunk, column + ((y & 31) << 10)) !== AIR) {
      tops[place] = y + 1;
      count += 1;
    }
  }
  return count;
}

function packed(blocks: Uint8Array): Chunk {
  return isUniform(blocks) ? (MATERIALS[blocks[0] ?? 0] ?? Material.air) : PackedChunk.of(blocks);
}

function isColumn(place: number, end: number): boolean {
  return Number.isInteger(place) && place >= 0 && place < end;
}

/** A byte for each block. Those of an open chunk are its own. */
function bytesOf(chunk: Chunk): Uint8Array {
  if (chunk instanceof PackedChunk) {
    return chunk.unpacked();
  }
  return chunk instanceof Uint8Array ? chunk : new Uint8Array(CHUNK_VOLUME).fill(chunk);
}

function blockIn(chunk: Chunk, index: number): Material {
  if (chunk instanceof PackedChunk) {
    return chunk.at(index);
  }
  return chunk instanceof Uint8Array ? (MATERIALS[chunk[index] ?? 0] ?? Material.air) : chunk;
}

function blockIndex(x: number, y: number, z: number): number {
  return x + (z + y * CHUNK_BLOCKS) * CHUNK_BLOCKS;
}

/** Where the chunk after the one that holds this block begins. */
function nextChunk(block: number): number {
  return (Math.floor(block / CHUNK_BLOCKS) + 1) * CHUNK_BLOCKS;
}
