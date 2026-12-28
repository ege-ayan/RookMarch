import { CHUNK_BLOCKS } from "./dimensions.ts";
import { Material } from "./material.ts";

/** How many blocks a chunk has, and how many of them lie at one height. */
export const CHUNK_VOLUME = CHUNK_BLOCKS ** 3;
const LAYER_BLOCKS = CHUNK_BLOCKS ** 2;

/** What two blocks can share a byte for. */
const MOST_IN_HALF_A_BYTE = 16;
/** Added to the number of a layer that has more than one material, to tell it from one that has not. */
const MIXED = 0x100;

const MATERIALS: readonly Material[] = Object.values(Material);

type Contents = { layers: Uint16Array; palette: Uint8Array; blocks: Uint8Array };
export type PackedParts = readonly [layers: Uint8Array, palette: Uint8Array, blocks: Uint8Array];

/**
 * The blocks of a chunk in a fraction of the memory. Most layers of the ground and of the sky above it are of one material,
 * and few chunks have more than sixteen, so that two blocks fit into a byte. It never changes.
 */
export class PackedChunk {
  /** For each height its only material, or where its blocks are among those of the mixed layers. */
  readonly #layers: Uint16Array;
  readonly #palette: Uint8Array;
  /** By number in the palette: half a byte for each block, or a whole one where there are too many materials. */
  readonly #blocks: Uint8Array;
  readonly #isHalved: boolean;

  private constructor({ layers, palette, blocks }: Contents) {
    this.#layers = layers;
    this.#palette = palette;
    this.#isHalved = palette.length <= MOST_IN_HALF_A_BYTE;
    this.#blocks = blocks;
  }

  static of(blocks: Uint8Array): PackedChunk {
    const numbers = new Uint8Array(MATERIALS.length);
    const palette: number[] = [];
    let mixed = 0;
    const layers = new Uint16Array(CHUNK_BLOCKS);
    for (let y = 0; y < CHUNK_BLOCKS; y += 1) {
      const start = y * LAYER_BLOCKS;
      if (isUniform(blocks, start, LAYER_BLOCKS)) {
        layers[y] = blocks[start] ?? Material.air;
        continue;
      }
      layers[y] = MIXED + mixed;
      mixed += 1;
      for (let index = start; index < start + LAYER_BLOCKS; index += 1) {
        const material = blocks[index] ?? Material.air;
        if (numbers[material] === 0) {
          palette.push(material);
          numbers[material] = palette.length;
        }
      }
    }
    const pack = palette.length <= MOST_IN_HALF_A_BYTE ? halved : whole;
    return new PackedChunk({
      layers,
      palette: Uint8Array.from(palette),
      blocks: pack(blocks, numbers, layers, mixed),
    });
  }

  /** The same chunk again from what `parts` has given. */
  static from([layers, palette, blocks]: PackedParts): PackedChunk {
    return new PackedChunk({ layers: new Uint16Array(layers.slice().buffer), palette, blocks });
  }

  /** All that there is to it, for a file. */
  get parts(): PackedParts {
    return [new Uint8Array(this.#layers.buffer), this.#palette, this.#blocks];
  }

  /** How many bytes its blocks take. */
  get bytes(): number {
    return this.#blocks.length;
  }

  at(index: number): Material {
    const layer = this.#layers[index >> 10] ?? Material.air;
    if (layer < MIXED) {
      return MATERIALS[layer] ?? Material.air;
    }
    const place = ((layer - MIXED) << 10) | (index & (LAYER_BLOCKS - 1));
    const number = this.#isHalved
      ? ((this.#blocks[place >> 1] ?? 0) >> ((place & 1) << 2)) & 0xf
      : (this.#blocks[place] ?? 0);
    return MATERIALS[this.#palette[number] ?? Material.air] ?? Material.air;
  }

  /** The only material at a height, or null. */
  layerMaterial(y: number): Material | null {
    const layer = this.#layers[y] ?? Material.air;
    return layer < MIXED ? (MATERIALS[layer] ?? Material.air) : null;
  }

  /** Whether any of its blocks may be of a material. */
  mayHave(material: Material): boolean {
    return this.#palette.includes(material) || this.#layers.includes(material);
  }

  /** A byte for each block again. */
  unpacked(): Uint8Array {
    const blocks = new Uint8Array(CHUNK_VOLUME);
    for (let y = 0; y < CHUNK_BLOCKS; y += 1) {
      const start = y * LAYER_BLOCKS;
      const layer = this.#layers[y] ?? Material.air;
      if (layer < MIXED) {
        blocks.fill(layer, start, start + LAYER_BLOCKS);
      } else {
        for (let index = start; index < start + LAYER_BLOCKS; index += 1) {
          blocks[index] = this.at(index);
        }
      }
    }
    return blocks;
  }
}

/** Whether so many blocks from one on are all of the same material. Both are a multiple of four. */
export function isUniform(blocks: Uint8Array, start = 0, count = blocks.length): boolean {
  // Four at a time, as this is asked of every block of a map.
  const fours = new Uint32Array(blocks.buffer, blocks.byteOffset + start, count >> 2);
  const [first = 0] = fours;
  for (let index = 1; index < fours.length; index += 1) {
    if (fours[index] !== first) {
      return false;
    }
  }
  return first === Math.imul(first & 0xff, 0x01_01_01_01) >>> 0;
}

/** The mixed layers with two blocks to a byte. */
function halved(blocks: Uint8Array, numbers: Uint8Array, layers: Uint16Array, mixed: number): Uint8Array {
  const packed = new Uint8Array((mixed * LAYER_BLOCKS) / 2);
  for (let y = 0; y < CHUNK_BLOCKS; y += 1) {
    const layer = (layers[y] ?? 0) - MIXED;
    for (let index = 0; layer >= 0 && index < LAYER_BLOCKS; index += 2) {
      const from = y * LAYER_BLOCKS + index;
      const [even, odd] = [numbers[blocks[from] ?? 0] ?? 1, numbers[blocks[from + 1] ?? 0] ?? 1];
      packed[(layer * LAYER_BLOCKS + index) >> 1] = (even - 1) | ((odd - 1) << 4);
    }
  }
  return packed;
}

function whole(blocks: Uint8Array, numbers: Uint8Array, layers: Uint16Array, mixed: number): Uint8Array {
  const packed = new Uint8Array(mixed * LAYER_BLOCKS);
  for (let y = 0; y < CHUNK_BLOCKS; y += 1) {
    const layer = (layers[y] ?? 0) - MIXED;
    for (let index = 0; layer >= 0 && index < LAYER_BLOCKS; index += 1) {
      packed[layer * LAYER_BLOCKS + index] = (numbers[blocks[y * LAYER_BLOCKS + index] ?? 0] ?? 1) - 1;
    }
  }
  return packed;
}
