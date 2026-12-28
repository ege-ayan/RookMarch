import { Material } from "#/world/material.ts";

import { rolling, scatter } from "../terrain.ts";
import { bite } from "./house.ts";
import type { Plot } from "./plot.ts";
import { heapRubble } from "./props.ts";

/** What the war has done to a building, from nothing at all to a heap that knows where its walls were. */
export const Wear = { whole: 0, holed: 1, split: 2, gutted: 3, ruined: 4 } as const;
export type Wear = (typeof Wear)[keyof typeof Wear];

/** How high its walls are and how high it is with its roof, and from one floor to the next. In blocks. */
type Build = { top: number; roof: number; storey: number };

export function wearDown(plot: Plot, wear: Wear, build: Build): void {
  switch (wear) {
    case Wear.whole:
      return;
    case Wear.holed:
      shell(plot, build);
      return;
    case Wear.split:
      split(plot, build);
      return;
    case Wear.gutted:
      gut(plot, build);
      return;
    case Wear.ruined:
      flatten(plot, build);
      return;
  }
}

/** From 0 to 1, different for every building, changing over a few metres. */
function unevenness({ seed }: Plot, along: number, back: number): number {
  return rolling(along + (seed % 997) * 3, back + (seed % 991) * 5, 9);
}

/** Two hits: one in the roof and one in a wall. */
function shell(plot: Plot, { top, storey }: Build): void {
  const { width, depth, seed } = plot;
  bite(plot, [3 + (seed % Math.max(1, width - 8)), top, Math.floor(depth / 2) - 2 + (seed % 5)], 5);
  const along = 4 + (Math.floor(seed / 7) % Math.max(1, width - 9));
  bite(plot, [along, top - Math.floor(storey / 2), 0], 4);
  heapRubble(plot, [along, -2], 3);
}

/** One end has come down, and the rooms of the other lie open. */
function split(plot: Plot, build: Build): void {
  const { width, depth, seed } = plot;
  const isLeft = seed % 2 === 0;
  for (let along = -1; along <= width; along += 1) {
    // From the end that is gone.
    const inward = isLeft ? along : width - 1 - along;
    for (let back = -1; back <= depth; back += 1) {
      splitAt(plot, [along, back], inward, build);
    }
  }
  for (const back of [3, depth - 5]) {
    heapRubble(plot, [isLeft ? -2 : width + 1, back], 4);
  }
}

function splitAt(plot: Plot, [along, back]: readonly [number, number], inward: number, { top, roof }: Build): void {
  const { width, depth } = plot;
  const ragged = (scatter(along, back) % 3) * 0.5;
  const past = inward - width * (0.34 + unevenness(plot, along, back) * 0.22) - ragged;
  if (past >= 4) {
    return;
  }
  // It leans back further the higher it gets.
  const keeps = past < 0 ? 1 : Math.min(roof, Math.max(2, top + Math.floor((past - 4) * 3.5)));
  plot.column(along, back, [keeps, roof], Material.air);
  const isInside = inward >= 0 && back >= 0 && back < depth;
  if (past < 0 && isInside) {
    plot.column(along, back, [0, heap(plot, along, back, 3)], Material.rubble);
  }
}

/** Burnt out: the fronts stand, with nothing behind their windows but what is left of the floors. */
function gut(plot: Plot, { top, roof, storey }: Build): void {
  const { width, depth, seed } = plot;
  for (let along = -1; along <= width; along += 1) {
    for (let back = -1; back <= depth; back += 1) {
      const toWall = Math.min(along, back, width - 1 - along, depth - 1 - back);
      const luck = unevenness(plot, along, back);
      if (toWall <= 0) {
        const keeps = Math.floor(top * (0.5 + luck * 0.62)) + (scatter(along + seed, back) % 2);
        plot.column(along, back, [Math.min(keeps, top + 1), roof], Material.air);
      } else {
        clearRoom(plot, [along, back], { top, roof, storey }, toWall <= 1 + luck * 5);
        plot.column(along, back, [0, heap(plot, along, back, 2)], Material.rubble);
      }
    }
  }
  sootWindows(plot, top);
}

/** Everything over one place inside goes, but for the floors where they still hold on to a wall. */
function clearRoom(plot: Plot, [along, back]: readonly [number, number], { top, roof, storey }: Build, holds: boolean) {
  if (!holds) {
    plot.column(along, back, [0, roof], Material.air);
    return;
  }
  for (let floor = 0; floor < top; floor += storey) {
    plot.column(along, back, [floor, Math.min(floor + storey - 1, top)], Material.air);
  }
  plot.column(along, back, [top - 1, roof], Material.air);
}

/** Black streaks where the fire came out. */
function sootWindows(plot: Plot, top: number): void {
  const { width, depth } = plot;
  for (let along = 1; along < width - 1; along += 1) {
    for (const back of [0, depth - 1]) {
      for (let up = 2; up < top; up += 1) {
        const isLintel = plot.isSolid(along, up, back) && !plot.isSolid(along, up - 1, back);
        if (isLintel && scatter(along >> 1, up) % 3 !== 0) {
          plot.column(along, back, [up, up + 1 + (scatter(along, up) % 2)], Material.sootyBrick);
          up += 2;
        }
      }
    }
  }
}

/** Only stumps of its walls are left, and what fell down lies between them. */
function flatten(plot: Plot, { top, roof }: Build): void {
  const { width, depth } = plot;
  for (let along = -1; along <= width; along += 1) {
    for (let back = -1; back <= depth; back += 1) {
      const toWall = Math.min(along, back, width - 1 - along, depth - 1 - back);
      const luck = unevenness(plot, along, back);
      if (toWall === 0) {
        // Corners stand longest.
        const toCorner = Math.min(along, width - 1 - along) + Math.min(back, depth - 1 - back);
        const corner = Math.max(0, 5 - toCorner) * 0.12;
        const keeps = 2 + Math.floor(top * Math.min(1, luck * luck + corner) * 0.85) + (scatter(along, back) % 2);
        plot.column(along, back, [keeps, roof], Material.air);
      } else {
        plot.column(along, back, [0, roof], Material.air);
        if (toWall > 0) {
          plot.column(along, back, [0, heap(plot, along, back, 3.4)], Material.rubble);
        }
      }
    }
  }
}

/** How high rubble lies there. It rises slowly enough to walk over. */
function heap(plot: Plot, along: number, back: number, most: number): number {
  return Math.max(0, Math.floor(rolling(along * 0.8 + plot.seed, back * 0.8, 8) * (most + 0.9) - 0.3));
}
