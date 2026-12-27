import { Material } from "#/world/material.ts";

import { scatter } from "../terrain.ts";
import type { Plot } from "./plot.ts";
import { heapRubble } from "./props.ts";

export const State = { whole: 0, holed: 1, ruined: 2 } as const;
export type State = (typeof State)[keyof typeof State];

export type HouseLook = {
  storeys: 1 | 2;
  walls: Material;
  /** Corners, sills and shutters. */
  trim: Material;
  roof: Material;
  state: State;
};

/** From one floor to the next, the floor itself included, in blocks. */
export const STOREY = 6;
const DOOR = { width: 3, height: 5 } as const;
const STAIRS = { width: 3, start: 3 } as const;
const WINDOW = { width: 2, height: 3, sill: 2, every: 5 } as const;
/** Houses at least this wide have two rooms. */
const TWO_ROOMS = 20;

/**
 * A house with a door at the front and one at the back, so that nobody is trapped in it. It is entered
 * left of the middle; the stairs are on the right.
 */
export function buildHouse(plot: Plot, look: HouseLook): void {
  const top = look.storeys * STOREY;
  layFoundation(plot, Material.wood);
  raiseWalls(plot, look, top);
  for (let floor = 0; floor < top; floor += STOREY) {
    cutWindows(plot, look, floor);
  }
  cutDoors(plot);
  if (look.state === State.ruined) {
    ruin(plot, top);
    return;
  }
  if (plot.width >= TWO_ROOMS) {
    divide(plot, look);
  }
  furnish(plot);
  for (let level = STOREY; level <= top; level += STOREY) {
    plot.fill([1, level - 1, 1], [plot.width - 1, level, plot.depth - 1], Material.wood);
  }
  if (look.storeys === 2) {
    climb(plot);
  }
  raiseGable(plot, look, top);
  raiseChimney(plot, top);
  if (look.state === State.holed) {
    hole(plot, top);
  }
}

/** Level ground to build on, down to where the soil under it is untouched. */
export function layFoundation(plot: Plot, floor: Material): void {
  const { width, depth } = plot;
  plot.fill([0, 0, 0], [width, STOREY * 3, depth], Material.air);
  plot.fill([0, -5, 0], [width, -1, depth], Material.stone);
  plot.fill([0, -1, 0], [width, 0, depth], floor);
}

function raiseWalls(plot: Plot, { walls, trim }: HouseLook, top: number): void {
  const { width, depth } = plot;
  plot.fill([0, 0, 0], [width, top, depth], walls);
  plot.fill([0, 0, 0], [width, 1, depth], Material.stone);
  for (const along of [0, width - 1]) {
    for (const back of [0, depth - 1]) {
      plot.column(along, back, [0, top], trim);
    }
  }
  plot.fill([1, 0, 1], [width - 1, top, depth - 1], Material.air);
}

function cutWindows(plot: Plot, { trim }: HouseLook, floor: number): void {
  const { width, depth } = plot;
  const [low, high] = [floor + WINDOW.sill, floor + WINDOW.sill + WINDOW.height];
  for (let along = 3; along < width - 4; along += WINDOW.every) {
    for (const back of [0, depth - 1]) {
      plot.fill([along - 1, low, back], [along + WINDOW.width + 1, high, back + 1], trim);
      plot.fill([along, low, back], [along + WINDOW.width, high, back + 1], Material.air);
    }
  }
  for (let back = 4; back < depth - 4; back += WINDOW.every + 1) {
    for (const along of [0, width - 1]) {
      plot.fill([along, low, back], [along + 1, high, back + WINDOW.width], Material.air);
    }
  }
}

export function cutDoors(plot: Plot): void {
  const along = doorOf(plot);
  for (const back of [0, plot.depth - 1]) {
    plot.fill([along - 1, 0, back], [along + DOOR.width + 1, DOOR.height + 1, back + 1], Material.stone);
    plot.fill([along, 0, back], [along + DOOR.width, DOOR.height, back + 1], Material.air);
  }
}

function doorOf({ width }: Plot): number {
  return Math.max(3, Math.floor(width / 3) - 1);
}

/** A wall between two rooms with a wide passage in the middle. */
function divide(plot: Plot, { walls }: HouseLook): void {
  const along = Math.floor(plot.width * 0.55);
  const middle = Math.floor(plot.depth / 2);
  plot.fill([along, 0, 1], [along + 1, STOREY - 1, plot.depth - 1], walls);
  plot.fill([along, 0, middle - 2], [along + 1, DOOR.height, middle + 2], Material.air);
}

/** Along the walls, out of the way from door to door. */
function furnish(plot: Plot): void {
  const { depth, seed } = plot;
  const middle = Math.floor(depth / 2);
  plot.fill([1, 0, middle - 1], [2 + (seed % 2), 2, middle + 2], Material.wood);
  if (seed % 3 === 0) {
    plot.fill([1, 0, depth - 3], [2, 4, depth - 1], Material.wood);
  } else {
    plot.fill([1, 0, 1], [2, 3, 3], seed % 3 === 1 ? Material.metal : Material.brick);
  }
}

/** Stairs along the wall on the right, with the floor above them open. */
export function climb(plot: Plot): void {
  const [from, to] = [plot.width - 1 - STAIRS.width, plot.width - 1];
  // Whoever climbs still has their back over the floor when they set foot on the first step.
  plot.fill([from, STOREY - 1, STAIRS.start - 1], [to, STOREY, STAIRS.start + STOREY], Material.air);
  for (let step = 0; step < STOREY; step += 1) {
    const back = STAIRS.start + step;
    plot.fill([from, 0, back], [to, step + 1, back + 1], Material.wood);
  }
}

/** A roof that hangs one block over the front and the back, hollow below its tiles. */
export function raiseGable(plot: Plot, { walls, roof }: Pick<HouseLook, "walls" | "roof">, top: number): void {
  const { width, depth } = plot;
  const layers = layersOf(plot);
  for (let layer = 0; layer < layers; layer += 1) {
    const [front, back] = [layer - 1, depth + 1 - layer];
    const up = top + layer;
    for (const along of [0, width - 1]) {
      if (front + 1 < back - 1) {
        plot.fill([along, up, front + 1], [along + 1, up + 1, back - 1], walls);
      }
    }
    plot.fill([-1, up, front], [width + 1, up + 1, Math.min(front + 2, back)], roof);
    plot.fill([-1, up, Math.max(back - 2, front)], [width + 1, up + 1, back], roof);
  }
}

/** Through a gable, for those that people live under. */
export function raiseChimney(plot: Plot, top: number): void {
  const { width, depth, seed } = plot;
  const along = seed % 2 === 0 ? 2 : width - 4;
  const behind = Math.floor(depth / 2) + 1;
  plot.fill([along, top, behind], [along + 2, top + layersOf(plot) + 3, behind + 2], Material.brick);
}

function layersOf({ depth }: Plot): number {
  return Math.ceil((depth + 2) / 2);
}

/** What a shell has torn out of a corner, and the heap below it. */
function hole(plot: Plot, top: number): void {
  const { width, depth, seed } = plot;
  const [along, back] = [seed % 2 === 0 ? 1 : width - 2, seed % 3 === 0 ? depth - 2 : 1];
  bite(plot, [along, top - 1, back], 5);
  heapRubble(plot, [along === 1 ? -1 : width, back === 1 ? -1 : depth], 3);
}

/** Removes what is within so many blocks of a place, with a ragged edge. */
export function bite(plot: Plot, [along, up, back]: readonly [number, number, number], reach: number): void {
  for (let a = along - reach; a <= along + reach; a += 1) {
    for (let b = back - reach; b <= back + reach; b += 1) {
      const aside = Math.hypot(a - along, b - back);
      const half = Math.floor(Math.sqrt(Math.max(0, reach ** 2 - aside ** 2))) - (scatter(a, b) % 2);
      if (half > 0) {
        plot.column(a, b, [Math.max(0, up - half), up + half], Material.air);
      }
    }
  }
}

/** Only walls are left, of uneven height, around what fell down between them. */
function ruin(plot: Plot, top: number): void {
  const { width, depth, seed } = plot;
  for (let along = 0; along < width; along += 1) {
    for (let back = 0; back < depth; back += 1) {
      const isWall = along === 0 || back === 0 || along === width - 1 || back === depth - 1;
      const height = 2 + (scatter(Math.floor(along / 3) + seed, Math.floor(back / 3)) % (top - 2));
      if (isWall) {
        plot.column(along, back, [height + (scatter(along, back) % 2), top], Material.air);
      }
    }
  }
  heapRubble(plot, [width - 5, depth - 5], 4);
  heapRubble(plot, [width - 4, 4], 3);
}
