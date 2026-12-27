import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { bite, layFoundation, STOREY } from "./house.ts";
import { disc } from "./landmarks.ts";
import type { Plot } from "./plot.ts";
import { heapRubble } from "./props.ts";

/** A chimney of brick on a foot of core. `x` and `z` are its middle, in blocks. */
export function buildChimney(world: VoxelWorld, x: number, z: number, height: number): void {
  const ground = world.groundAt(x, z);
  world.fill({ from: [x - 7, ground - 1, z - 7], to: [x + 7, ground, z + 7] }, Material.concrete);
  world.fill({ from: [x - 6, ground, z - 6], to: [x + 6, ground + 6, z + 6] }, Material.brick);
  const thirds = [5, 4, 3] as const;
  for (const [index, reach] of thirds.entries()) {
    const [from, to] = [index, index + 1].map((third) => ground + Math.floor((height * third) / thirds.length));
    disc(world, [x, z], reach, [from ?? 0, to ?? 0], Material.brick);
    disc(world, [x, z], reach, [(to ?? 0) - 2, to ?? 0], Material.sootyBrick);
  }
  disc(world, [x, z], 2, [ground, ground + Math.floor(height / 3)], Material.core);
  disc(world, [x, z], 2, [ground + height - 12, ground + height], Material.air);
}

const SILO = { base: 10, top: 38, roof: 46 } as const;

/**
 * A grain elevator, 36 blocks wide and 28 deep: a ground floor to fight in, six round bins over it, and a
 * loft on top with slits. One ladder leads up inside, and one outside.
 */
export function buildSilo(world: VoxelWorld, plot: Plot, [x, z]: readonly [number, number]): void {
  const { width, depth, ground } = plot;
  const { base, top, roof } = SILO;
  layFoundation(plot, Material.concrete);
  plot.fill([0, 0, 0], [width, base, depth], Material.concrete);
  plot.fill([1, 0, 1], [width - 1, base - 1, depth - 1], Material.air);
  for (const along of [11, 23]) {
    for (const back of [8, 18]) {
      plot.fill([along, 0, back], [along + 2, base, back + 2], Material.core);
    }
  }
  for (const along of [6, 18, 30]) {
    for (const back of [7, 21]) {
      const middle = [x + along, z + back] as const;
      disc(world, middle, 6, [ground + base, ground + top], Material.concrete);
      disc(world, middle, 5, [ground + base, ground + top - 1], Material.core);
    }
  }
  plot.fill([0, top - 1, 1], [width, top, depth - 1], Material.concrete);
  plot.fill([0, top, 4], [width, roof, depth - 4], Material.concrete);
  plot.fill([1, top, 5], [width - 1, roof - 1, depth - 5], Material.air);
  for (const back of [4, depth - 5]) {
    for (const along of [5, 16, 27]) {
      plot.fill([along, top + 2, back], [along + 4, top + 4, back + 1], Material.air);
    }
  }
  for (const along of [0, width - 1]) {
    plot.fill([along, top + 2, 11], [along + 1, top + 4, 17], Material.air);
  }
  // Doors on every side, and windows between them.
  for (const back of [0, depth - 1]) {
    plot.fill([15, 0, back], [21, 7, back + 1], Material.air);
    plot.fill([4, 2, back], [8, 5, back + 1], Material.air);
    plot.fill([28, 2, back], [32, 5, back + 1], Material.air);
  }
  for (const along of [0, width - 1]) {
    plot.fill([along, 0, 11], [along + 1, 6, 16], Material.air);
  }
  climbSilo(plot);
}

function climbSilo(plot: Plot): void {
  const { width, depth } = plot;
  const { base, top } = SILO;
  // The shaft lies between the bins in the middle, where a pillar carries its ladder.
  plot.fill([11, base - 1, 13], [13, top, 15], Material.air);
  plot.fill([13, 0, 13], [14, top, 15], Material.core);
  plot.ladder(12, 13, [1, 0], [0, top]);
  // Outside it hangs on the narrow side, and ends at a door in the loft.
  const middle = Math.floor(depth / 2);
  plot.fill([width - 2, base, middle - 1], [width - 1, top, middle + 1], Material.core);
  plot.fill([width - 1, base, middle - 1], [width, top, middle + 1], Material.concrete);
  plot.column(width - 1, middle + 3, [0, top], Material.concrete);
  plot.fill([width - 1, top, middle + 2], [width, top + 5, middle + 5], Material.air);
  plot.ladder(width, middle + 3, [-1, 0], [0, top]);
}

/** A room on stilts over the tracks, with windows all around. 12 blocks wide and 10 deep. */
export function buildSignalBox(plot: Plot): void {
  const { width, depth } = plot;
  const [floor, top] = [9, 15];
  layFoundation(plot, Material.gravel);
  plot.fill([2, 0, 2], [width - 2, floor, depth - 2], Material.brick);
  plot.fill([3, 0, 3], [width - 3, floor - 1, depth - 3], Material.air);
  plot.fill([4, 0, 2], [7, 5, 3], Material.air);
  plot.fill([4, 0, depth - 3], [7, 5, depth - 2], Material.air);
  plot.fill([0, floor - 1, 0], [width, floor, depth], Material.wood);
  plot.fill([0, floor, 0], [width, top, depth], Material.wood);
  plot.fill([1, floor, 1], [width - 1, top, depth - 1], Material.air);
  plot.fill([1, floor + 2, 0], [width - 1, floor + 5, depth], Material.air);
  plot.fill([0, floor + 2, 1], [width, floor + 5, depth - 1], Material.air);
  for (const along of [0, width - 1]) {
    for (const back of [0, depth - 1]) {
      plot.column(along, back, [floor, top], Material.wood);
    }
  }
  plot.fill([-1, top, -1], [width + 1, top + 1, depth + 1], Material.slate);
  // Up from both sides of the tracks.
  plot.fill([5, floor, 0], [8, floor + 5, 1], Material.air);
  plot.column(6, 0, [0, floor], Material.wood);
  plot.ladder(6, -1, [0, 1], [0, floor]);
  plot.fill([5, floor, depth - 1], [8, floor + 5, depth], Material.air);
  plot.column(6, depth - 1, [0, floor], Material.wood);
  plot.ladder(6, depth, [0, -1], [0, floor]);
}

export type FlatsLook = {
  storeys: 3 | 4;
  walls: Material;
  /** Nothing is left of its front above the ground floor. */
  isTornOpen: boolean;
};

const ROOM = 18;
/** Both flights of stairs begin so far from the front. */
const FLIGHTS = [3, 15] as const;

/** A block of flats, after a year of war: rooms beside each other, stairs at the right end, a ladder behind the left one. */
export function buildFlats(plot: Plot, { storeys, walls, isTornOpen }: FlatsLook): void {
  const { width, depth, seed } = plot;
  const top = storeys * STOREY;
  layFoundation(plot, Material.concrete);
  plot.fill([0, 0, 0], [width, top + 3, depth], Material.air);
  plot.fill([0, 0, 0], [width, top, depth], walls);
  plot.fill([1, 0, 1], [width - 1, top, depth - 1], Material.air);
  for (let floor = 0; floor < top; floor += STOREY) {
    cutRooms(plot, floor, walls);
  }
  for (let level = STOREY; level <= top; level += STOREY) {
    plot.fill([1, level - 1, 1], [width - 1, level, depth - 1], level === top ? Material.concrete : Material.wood);
  }
  for (let storey = 0; storey < storeys - 1; storey += 1) {
    climb(plot, storey * STOREY, FLIGHTS[storey % 2 === 0 ? 0 : 1]);
  }
  hangLadder(plot, top - STOREY);
  if (isTornOpen) {
    tearFront(plot, top);
  }
  // Shells have opened its roof and one of its upper corners.
  bite(plot, [seed % 2 === 0 ? 8 : 24, top, depth - 6], 8);
  bite(plot, [2, top - 2, 3], 7);
  heapRubble(plot, [6, -3], 4);
}

/** Windows in both long walls, rooms with a passage from one to the next, and doors on the ground. */
function cutRooms(plot: Plot, floor: number, walls: Material): void {
  const { width, depth } = plot;
  for (let along = 4; along < width - 5; along += 6) {
    for (const back of [0, depth - 1]) {
      plot.fill([along, floor + 2, back], [along + 3, floor + 5, back + 1], Material.air);
    }
  }
  for (let along = ROOM; along < width - 8; along += ROOM) {
    plot.fill([along, floor, 1], [along + 1, floor + STOREY - 1, depth - 1], walls);
    const door = floor % (STOREY * 2) === 0 ? 5 : depth - 9;
    plot.fill([along, floor, door], [along + 1, floor + 5, door + 4], Material.air);
  }
  if (floor === 0) {
    for (let along = 9; along < width - 5; along += ROOM) {
      plot.fill([along, 0, 0], [along + 4, 5, 1], Material.air);
      plot.fill([along, 0, depth - 1], [along + 4, 5, depth], Material.air);
    }
  }
}

function climb(plot: Plot, floor: number, start: number): void {
  const [from, to] = [plot.width - 4, plot.width - 1];
  plot.fill([from, floor + STOREY - 1, start - 1], [to, floor + STOREY, start + STOREY], Material.air);
  for (let step = 0; step < STOREY; step += 1) {
    plot.fill([from, floor, start + step], [to, floor + step + 1, start + step + 1], Material.concrete);
  }
}

/** On the back wall, past every floor up to the last. */
function hangLadder(plot: Plot, top: number): void {
  const { depth } = plot;
  plot.column(2, depth - 1, [0, top], Material.brick);
  plot.fill([1, top, depth - 1], [4, top + 5, depth], Material.air);
  plot.ladder(2, depth, [0, -1], [0, top]);
}

/** The rooms lie open like those of a doll's house, with ragged floors. */
function tearFront(plot: Plot, top: number): void {
  for (let along = 1; along < plot.width - 5; along += 1) {
    for (let level = STOREY; level < top; level += STOREY) {
      const ragged = 1 + ((((along + plot.seed) >> 2) * 7 + level) % 3);
      plot.fill([along, level, 0], [along + 1, level + STOREY, 1], Material.air);
      plot.fill([along, level + STOREY - 1, 0], [along + 1, level + STOREY, ragged], Material.air);
    }
  }
  heapRubble(plot, [20, -3], 5);
  heapRubble(plot, [44, -4], 5);
}
