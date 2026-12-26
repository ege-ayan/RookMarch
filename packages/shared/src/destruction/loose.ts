import { WORLD_BLOCKS } from "../world/dimensions.ts";
import { Material } from "../world/material.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import type { Block } from "./shatter.ts";

/** More blocks than anything on the map has that could fall. The search ends there, and it stays. */
const MOST_BLOCKS = 12_000;

/** Below comes last: that is where the search goes first, as the ground is there. */
const NEIGHBOURS = [
  [0, 1, 0],
  [1, 0, 0],
  [-1, 0, 0],
  [0, 0, 1],
  [0, 0, -1],
  [0, -1, 0],
] as const;

type IsBedrock = (x: number, y: number, z: number) => boolean;

/** The blocks that have nothing to stand on any more after others around them were taken away. */
export function looseBlocks(world: VoxelWorld, taken: readonly Block[], isBedrock: IsBedrock): Block[] {
  const held = new Set<number>();
  const loose = new Set<number>();
  for (const { place } of taken) {
    for (const [awayX, awayY, awayZ] of NEIGHBOURS) {
      const start = [place[0] + awayX, place[1] + awayY, place[2] + awayZ] as const;
      const key = keyOf(...start);
      if (world.isSolidAt(...start) && !held.has(key) && !loose.has(key)) {
        const { piece, isHeld } = pieceAround(world, start, held, isBedrock);
        const found = isHeld ? held : loose;
        for (const block of piece) {
          found.add(block);
        }
      }
    }
  }
  return Array.from(loose, (key) => {
    const place = placeOf(key);
    return { place, material: world.materialAt(...place) };
  });
}

/** Everything that hangs together with a block, or only a part of it once that turns out to be held. */
function pieceAround(
  world: VoxelWorld,
  start: Block["place"],
  held: ReadonlySet<number>,
  isBedrock: IsBedrock,
): { piece: Set<number>; isHeld: boolean } {
  const piece = new Set([keyOf(...start)]);
  const open = [start];
  for (let block = open.pop(); block !== undefined; block = open.pop()) {
    const [x, y, z] = block;
    const isCore = world.materialAt(x, y, z) === Material.core;
    if (isCore || held.has(keyOf(x, y, z)) || isBedrock(x, y, z) || piece.size > MOST_BLOCKS) {
      return { piece, isHeld: true };
    }
    for (const [awayX, awayY, awayZ] of NEIGHBOURS) {
      const next = [x + awayX, y + awayY, z + awayZ] as const;
      const key = keyOf(...next);
      if (world.isSolidAt(...next) && !piece.has(key)) {
        piece.add(key);
        open.push(next);
      }
    }
  }
  return { piece, isHeld: false };
}

/** One more on every side, as the search looks at what lies around the world too. */
const ROW = WORLD_BLOCKS.x + 2;

function keyOf(x: number, y: number, z: number): number {
  return x + 1 + (z + 1 + (y + 1) * ROW) * ROW;
}

function placeOf(key: number): Block["place"] {
  return [(key % ROW) - 1, Math.floor(key / (ROW * ROW)) - 1, (Math.floor(key / ROW) % ROW) - 1];
}
