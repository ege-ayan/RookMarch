import { scatter } from "../maps/terrain.ts";
import type { Position } from "../movement/collision.ts";
import { BLOCK_METRES, CRATER_BLOCKS, WORLD_BLOCKS } from "../world/dimensions.ts";
import { Material } from "../world/material.ts";
import type { Block, VoxelWorld } from "../world/voxel-world.ts";
import { looseBlocks } from "./loose.ts";

/** What a blast has taken out of the world: what it broke, and what then had nothing to stand on. */
export type Breach = { broken: readonly Block[]; fallen: readonly Block[] };

/** Every other material breaks if the power of a blast is still above this when it gets there. */
const RESISTANCE: Readonly<Record<Material, number>> = {
  [Material.air]: 0,
  [Material.core]: Number.POSITIVE_INFINITY,
  [Material.grass]: 3.5,
  [Material.soil]: 3.5,
  [Material.gravel]: 3.5,
  [Material.stone]: 3,
  [Material.brick]: 3,
  [Material.plaster]: 2.5,
  [Material.wood]: 1,
  [Material.roofTile]: 1.5,
  [Material.concrete]: 5,
  [Material.sandbag]: 3,
  [Material.foliage]: 0.5,
  [Material.hay]: 1,
  [Material.slate]: 1.5,
  [Material.metal]: 4.5,
  [Material.rust]: 4,
  [Material.rubble]: 3,
  [Material.mud]: 3.5,
  [Material.sand]: 3.5,
  [Material.clay]: 2,
  [Material.sootyBrick]: 3,
  [Material.cloth]: 0.5,
  [Material.lamp]: 0.4,
  [Material.snow]: 2,
  [Material.ice]: 3.5,
  [Material.water]: 5,
  [Material.asphalt]: 5,
  [Material.whitewash]: 2.5,
  [Material.ochre]: 2.5,
  [Material.needles]: 0.5,
  [Material.birch]: 1,
  [Material.wheat]: 0.5,
  [Material.copper]: 2.5,
  [Material.ash]: 2.5,
  [Material.canvas]: 0.5,
  [Material.carpet]: 1.5,
  [Material.wallpaper]: 2.5,
  [Material.marble]: 4,
  [Material.panelling]: 1.5,
  [Material.parquet]: 1.5,
  [Material.tile]: 2.5,
  [Material.brass]: 4,
};

/** How much of a blast a material takes until it breaks. */
export function resistanceOf(material: Material): number {
  return RESISTANCE[material];
}

const LEAST_RESISTANCE = RESISTANCE[Material.foliage];

/** A blast loses a power of 1 over this many blocks. */
const BLOCKS_PER_POWER = 2;

/** More than any two places of one hole are apart. */
const RAGGED_ROW = 1024;
/** Distances are whole numbers of these, as rounding could differ between computers. */
const STEPS_PER_BLOCK = 16;

/**
 * Breaks what a blast of this power reaches, and what falls because of that. In the same world, the
 * same arguments always break the same blocks. `from` must be a place as it is sent.
 */
export function shatter(world: VoxelWorld, from: Position, power: number): Breach {
  const reach = reachOf(power, LEAST_RESISTANCE);
  const [xs, zs] = [numbersAround(from[0], reach, WORLD_BLOCKS.x), numbersAround(from[2], reach, WORLD_BLOCKS.z)];
  const broken: Block[] = [];
  // From the lowest up. A bomb reaches more than a hundred thousand places, so most must cost next to nothing.
  for (const y of numbersAround(from[1], reach, WORLD_BLOCKS.y)) {
    for (const z of zs) {
      for (const x of xs) {
        const material = world.materialAt(x, y, z);
        if (material !== Material.air && isBroken(world, from, power, { place: [x, y, z], material })) {
          broken.push({ place: [x, y, z], material });
        }
      }
    }
  }
  return takeOut(world, broken);
}

/** Takes these blocks away, and what falls because of that. */
export function takeOut(world: VoxelWorld, broken: readonly Block[]): Breach {
  take(world, broken);
  const fallen = looseBlocks(world, broken, (x, y, z) => isBedrock(world, x, y, z));
  take(world, fallen);
  return { broken, fallen };
}

function take(world: VoxelWorld, blocks: readonly Block[]): void {
  for (const { place } of blocks) {
    world.setBlock({ place, material: Material.air });
  }
}

/** Whether nothing ever breaks this deep, so that everything stands on it in the end. */
function isBedrock(world: VoxelWorld, x: number, y: number, z: number): boolean {
  return y < world.groundAt(x, z) - CRATER_BLOCKS;
}

/** In blocks. */
function reachOf(power: number, resistance: number): number {
  return Math.max(0, power - resistance) * BLOCKS_PER_POWER;
}

function isBroken(world: VoxelWorld, from: Position, power: number, { place, material }: Block): boolean {
  const reach = reachOf(power, RESISTANCE[material]) * STEPS_PER_BLOCK;
  if (reach === 0) {
    return false;
  }
  const [x, y, z] = place;
  const ground = world.groundAt(x, z);
  if (isBedrock(world, x, y, z)) {
    return false;
  }
  const [awayX, awayY, awayZ] = [stepsAway(from[0], x), stepsAway(from[1], y), stepsAway(from[2], z)];
  if (y >= ground) {
    const ragged = reach + (scatter(x + y * RAGGED_ROW, z) % STEPS_PER_BLOCK) - STEPS_PER_BLOCK / 2;
    return awayX ** 2 + awayY ** 2 + awayZ ** 2 < ragged ** 2;
  }
  // Craters slope by a block every two blocks: the hull of a tank would catch on anything steeper.
  const depth = Math.max(awayY, stepsAway(ground * BLOCK_METRES, y));
  const width = reach + STEPS_PER_BLOCK - 2 * depth;
  return width > 0 && awayX ** 2 + awayZ ** 2 < width ** 2;
}

/** From the middle of a block, along one axis. */
function stepsAway(metres: number, block: number): number {
  return Math.round((metres / BLOCK_METRES) * STEPS_PER_BLOCK) - block * STEPS_PER_BLOCK - STEPS_PER_BLOCK / 2;
}

function numbersAround(metres: number, reach: number, end: number): number[] {
  const middle = Math.floor(metres / BLOCK_METRES);
  const first = Math.max(0, middle - reach - 1);
  const last = Math.min(end - 1, middle + reach + 1);
  return Array.from({ length: Math.max(0, last - first + 1) }, (_, index) => first + index);
}
