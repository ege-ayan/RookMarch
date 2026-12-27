import { Material } from "#/world/material.ts";

import { scatter } from "../terrain.ts";
import { bite, layFoundation } from "./house.ts";
import type { Plot } from "./plot.ts";
import { heapRubble } from "./props.ts";

/** Halls of a factory: a skeleton that nothing breaks, and panels between it that everything does. */

/** From one column of the skeleton to the next, in blocks. */
const BAY = 12;
const WINDOWS = { low: 8, high: 19 } as const;
/** From the floor of a hall to the walk under its roof, in blocks. */
const WALK = 12;
const WALK_WIDTH = 5;

/** An opening through both walls that face each other, or through one of them. In blocks. */
type Door = { along: number; width: number; height: number };

export type HallPlan = {
  panels: Material;
  /** In the front, in the back, and in both ends. */
  front: readonly Door[];
  back: readonly Door[];
  ends: readonly Door[];
};

/** A great hall with a saw-tooth roof, a walk along both of its long walls, and a crane that joins them. */
export function buildAssemblyHall(plot: Plot, plan: HallPlan): void {
  const { width, depth } = plot;
  const top = 28;
  clear(plot, top + 9);
  raiseSkeleton(plot, plan.panels, top);
  for (let along = BAY * 2; along < width - 2; along += BAY * 2) {
    for (const back of [32, 62]) {
      plot.fill([along - 1, 0, back], [along + 1, top, back + 2], Material.core);
    }
    plot.fill([along - 1, top - 1, 1], [along + 1, top, depth - 1], Material.metal);
  }
  raiseSawTeeth(plot, top);
  layWalks(plot, plan);
  cutDoors(plot, plan);
  for (const [along, back, reach] of [
    [20, 24, 6],
    [58, 74, 7],
    [104, 20, 8],
    [142, 66, 6],
  ] as const) {
    bite(plot, [along, top + 1, back], reach);
    heapRubble(plot, [along, back], 3);
  }
}

/** A smaller hall with a flat roof and an upper floor over one end. */
export function buildWorkshop(plot: Plot, plan: HallPlan): void {
  const { width, depth } = plot;
  const top = 15;
  clear(plot, top + 4);
  raiseSkeleton(plot, plan.panels, top);
  plot.fill([0, top, 0], [width, top + 1, depth], Material.concrete);
  for (let along = 8; along < width - 8; along += 14) {
    plot.fill([along, top, 8], [along + 6, top + 1, depth - 8], Material.air);
    for (let back = 8; back < depth - 8; back += 5) {
      plot.fill([along, top, back], [along + 6, top + 1, back + 1], Material.metal);
    }
  }
  // Offices look down into the hall. Stairs lead up to them, and a ladder.
  const loft = 22;
  plot.fill([1, 6, 1], [loft, 7, depth - 1], Material.wood);
  plot.fill([loft - 1, 7, 1], [loft, 9, depth - 1], Material.metal);
  for (const back of [1, depth - 5]) {
    plot.fill([loft - 1, 7, back], [loft, 9, back + 4], Material.air);
  }
  for (let step = 0; step < 7; step += 1) {
    plot.fill([loft + 6 - step, 0, 1], [loft + 7 - step, step + 1, 4], Material.concrete);
  }
  plot.column(loft - 1, depth - 3, [0, 6], Material.metal);
  plot.ladder(loft, depth - 3, [-1, 0], [0, 7]);
  cutDoors(plot, plan);
  bite(plot, [width - 14, top, Math.floor(depth / 2)], 7);
  heapRubble(plot, [width - 14, Math.floor(depth / 2) - 6], 3);
}

function clear(plot: Plot, height: number): void {
  layFoundation(plot, Material.concrete);
  plot.fill([0, 0, 0], [plot.width, height, plot.depth], Material.air);
}

/** Four walls between columns, with a band of windows wherever they are high enough. */
function raiseSkeleton(plot: Plot, panels: Material, top: number): void {
  const { width, depth } = plot;
  const high = Math.min(WINDOWS.high, top - 3);
  const low = Math.min(WINDOWS.low, high - 5);
  plot.fill([0, 0, 0], [width, top, depth], panels);
  plot.fill([0, 0, 0], [width, 1, depth], Material.concrete);
  plot.fill([0, low - 1, 0], [width, low, depth], Material.concrete);
  for (let along = 0; along < width; along += BAY) {
    for (const back of [0, depth - 1]) {
      glaze(plot, [along + 3, back], [low, high], "along");
    }
  }
  for (let back = 0; back < depth; back += BAY) {
    for (const along of [0, width - 1]) {
      glaze(plot, [along, back + 3], [low, high], "back");
    }
  }
  plot.fill([1, 0, 1], [width - 1, top, depth - 1], Material.air);
  for (let along = 0; along <= width; along += BAY) {
    const from = Math.min(Math.max(0, along - 1), width - 2);
    plot.fill([from, 0, 0], [from + 2, top, 2], Material.core);
    plot.fill([from, 0, depth - 2], [from + 2, top, depth], Material.core);
  }
  for (let back = BAY; back < depth; back += BAY) {
    plot.fill([0, 0, back - 1], [2, top, back + 1], Material.core);
    plot.fill([width - 2, 0, back - 1], [width, top, back + 1], Material.core);
  }
}

/** Two tall panes beside each other, of which some are boarded up. */
function glaze(
  plot: Plot,
  [along, back]: readonly [number, number],
  [low, high]: readonly [number, number],
  way: "along" | "back",
): void {
  for (const step of [0, 4]) {
    const isBoarded = scatter(along + step + plot.seed, back) % 6 === 0;
    const [a, b] = { along: [along + step, back] as const, back: [along, back + step] as const }[way];
    const [spanA, spanB] = { along: [3, 1] as const, back: [1, 3] as const }[way];
    plot.fill([a, low, b], [a + spanA, high, b + spanB], isBoarded ? Material.wood : Material.air);
  }
}

/** Each tooth rises to the right and ends in a wall of panes. */
function raiseSawTeeth(plot: Plot, top: number): void {
  const { width, depth } = plot;
  const [length, steps] = [BAY * 2, 6];
  const run = length / steps;
  for (let tooth = 0; tooth < width; tooth += length) {
    for (let step = 0; step < steps; step += 1) {
      const from = tooth + step * run;
      const to = Math.min(from + run + 1, tooth + length);
      plot.fill([from, top + step, 0], [to, top + step + 1, depth], Material.slate);
      for (const back of [0, depth - 1]) {
        plot.fill([from, top, back], [to, top + step + 1, back + 1], Material.brick);
      }
    }
    const end = tooth + length - 1;
    for (let back = 0; back < depth; back += 6) {
      plot.fill([end, top, back], [end + 1, top + steps, back + 1], Material.metal);
    }
    plot.fill([end, top, 0], [end + 1, top + 1, depth], Material.metal);
  }
}

function layWalks(plot: Plot, { front, back }: HallPlan): void {
  const { width, depth } = plot;
  const inner = depth - WALK_WIDTH;
  for (const [from, to, rail, doors] of [
    [1, WALK_WIDTH, WALK_WIDTH - 1, front],
    [inner, depth - 1, inner, back],
  ] as const) {
    plot.fill([1, WALK - 1, from], [width - 1, WALK, to], Material.metal);
    plot.fill([1, WALK, rail], [width - 1, WALK + 1, rail + 1], Material.metal);
    for (let along = BAY; along < width - 2; along += BAY) {
      const isInDoorway = doors.some((door) => along >= door.along - 2 && along < door.along + door.width + 2);
      if (!isInDoorway) {
        plot.column(along, rail, [0, WALK], Material.metal);
      }
    }
  }
  bridgeWithCrane(plot);
  for (let step = 0; step < WALK; step += 1) {
    plot.fill([8 + step, 0, WALK_WIDTH], [9 + step, step + 1, WALK_WIDTH + 3], Material.metal);
    plot.fill([width - 9 - step, 0, inner - 3], [width - 8 - step, step + 1, inner], Material.metal);
  }
  // Where the stairs and the ladders arrive, the rail is open.
  plot.fill([19, WALK, WALK_WIDTH - 1], [23, WALK + 1, WALK_WIDTH], Material.air);
  plot.fill([width - 23, WALK, inner], [width - 19, WALK + 1, inner + 1], Material.air);
  for (const [along, rail, way] of [
    [width - 8, WALK_WIDTH - 1, 1],
    [7, inner, -1],
  ] as const) {
    plot.fill([along - 1, WALK, rail], [along + 2, WALK + 1, rail + 1], Material.air);
    plot.column(along, rail, [0, WALK - 1], Material.metal);
    plot.ladder(along, rail + way, [0, way === 1 ? -1 : 1], [0, WALK]);
  }
  // From the walk in the back up to the roof.
  const hatch = BAY * 4;
  plot.fill([hatch - 1, 28, 2], [hatch + 1, 29, 4], Material.air);
  plot.ladder(hatch, 2, [0, -1], [WALK, 29]);
}

/** The crane has stopped halfway. Whoever crosses on it has to jump over its trolley's gap. */
function bridgeWithCrane(plot: Plot): void {
  const { width, depth } = plot;
  const along = Math.floor(width / 2) + BAY - 2;
  const middle = Math.floor(depth / 2);
  for (const [from, to] of [
    [WALK_WIDTH - 1, middle - 2],
    [middle + 1, depth - WALK_WIDTH + 1],
  ] as const) {
    plot.fill([along, WALK - 1, from], [along + 4, WALK, to], Material.rust);
  }
  for (const side of [along, along + 3]) {
    plot.fill([side, WALK, WALK_WIDTH + 1], [side + 1, WALK + 1, middle - 3], Material.metal);
    plot.fill([side, WALK, middle + 3], [side + 1, WALK + 1, depth - WALK_WIDTH - 1], Material.metal);
  }
  plot.fill([along + 1, WALK - 4, middle - 5], [along + 3, WALK - 1, middle - 3], Material.metal);
}

function cutDoors(plot: Plot, { front, back, ends }: HallPlan): void {
  const { width, depth } = plot;
  for (const { along, width: span, height } of front) {
    plot.fill([along, 0, 0], [along + span, height, 2], Material.air);
  }
  for (const { along, width: span, height } of back) {
    plot.fill([along, 0, depth - 2], [along + span, height, depth], Material.air);
  }
  for (const { along, width: span, height } of ends) {
    plot.fill([0, 0, along], [2, height, along + span], Material.air);
    plot.fill([width - 2, 0, along], [width, height, along + span], Material.air);
  }
}
