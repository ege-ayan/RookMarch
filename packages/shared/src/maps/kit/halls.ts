import { Material } from "#/world/material.ts";

import { bite, layFoundation } from "./house.ts";
import type { Plot } from "./plot.ts";
import { heapRubble } from "./props.ts";

export type HallLook = {
  walls: Material;
  trim: Material;
  floor: Material;
  /** Of its walls, at least 14 blocks. */
  height: number;
  /** Columns before its front, under a gable of stone. */
  hasPortico?: boolean;
  /** How many shells have come through its roof. */
  hits: number;
};

const GALLERY = { level: 7, deep: 5 } as const;
const BAY = 7;

/**
 * One great room with tall windows and a gallery along both long walls, at least 40 blocks wide and 28 deep: a station, a
 * store or a parliament. Doors lead in from all sides, stairs up to the galleries, and a ladder on to the roof.
 */
export function buildHall(plot: Plot, look: HallLook): void {
  const { width, depth, seed } = plot;
  const { walls, trim, floor, height, hasPortico = false, hits } = look;
  layFoundation(plot, floor);
  plot.fill([0, 0, 0], [width, height + 4, depth], Material.air);
  plot.fill([0, 0, 0], [width, height, depth], walls);
  plot.fill([1, 0, 1], [width - 1, height, depth - 1], Material.air);
  openWalls(plot, look);
  plot.fill([0, height - 1, -1], [width, height, depth + 1], trim);
  plot.fill([0, height, 0], [width, height + 2, depth], walls);
  plot.fill([1, height, 1], [width - 1, height + 2, depth - 1], Material.air);
  plot.fill([1, height - 1, 1], [width - 1, height, depth - 1], Material.concrete);
  raiseColumns(plot, height, trim);
  layGalleries(plot, height);
  cutGates(plot, trim);
  if (hasPortico) {
    raisePortico(plot, trim, height);
  }
  for (let hit = 0; hit < hits; hit += 1) {
    const along = 8 + ((seed * (hit + 3) + hit * 23) % (width - 16));
    const back = hit % 2 === 0 ? Math.floor(depth / 2) : 6 + ((seed + hit * 11) % (depth - 12));
    bite(plot, [along, height, back], 5 + (hit % 3));
    heapRubble(plot, [along, back], 4);
  }
}

/** Windows as high as two floors, with a frame around each and a pillar between them. */
function openWalls(plot: Plot, { trim, height }: HallLook): void {
  const { width, depth } = plot;
  for (let along = 3; along < width - 5; along += BAY) {
    for (const back of [0, depth - 1]) {
      plot.fill([along - 1, 2, back], [along + 4, height - 2, back + 1], trim);
      plot.fill([along, 3, back], [along + 3, height - 3, back + 1], Material.air);
      plot.fill([along, GALLERY.level, back], [along + 3, GALLERY.level + 1, back + 1], trim);
    }
  }
  for (let back = 4; back < depth - 6; back += BAY) {
    for (const along of [0, width - 1]) {
      plot.fill([along, 3, back], [along + 1, height - 3, back + 3], Material.air);
      plot.fill([along, GALLERY.level, back], [along + 1, GALLERY.level + 1, back + 3], trim);
    }
  }
}

function raiseColumns(plot: Plot, height: number, trim: Material): void {
  const { width, depth } = plot;
  for (let along = 9; along < width - 8; along += BAY * 2) {
    for (const back of [GALLERY.deep, depth - GALLERY.deep - 2]) {
      plot.fill([along, 0, back], [along + 2, height - 1, back + 2], Material.core);
      plot.fill([along - 1, 0, back - 1], [along + 3, 1, back + 3], trim);
    }
  }
}

function layGalleries(plot: Plot, height: number): void {
  const { width, depth } = plot;
  const { level, deep } = GALLERY;
  for (const [from, to, rail] of [
    [1, 1 + deep, deep],
    [depth - 1 - deep, depth - 1, depth - 1 - deep],
  ] as const) {
    plot.fill([1, level - 1, from], [width - 1, level, to], Material.wood);
    plot.fill([1, level, rail], [width - 1, level + 1, rail + 1], Material.metal);
  }
  // One flight at either end, across from each other.
  for (let step = 0; step < level; step += 1) {
    plot.fill([2 + step, 0, deep + 1], [3 + step, step + 1, deep + 4], Material.concrete);
    plot.fill(
      [width - 3 - step, 0, depth - deep - 4],
      [width - 2 - step, step + 1, depth - deep - 1],
      Material.concrete,
    );
  }
  plot.fill([level, level, deep], [level + 4, level + 1, deep + 1], Material.air);
  plot.fill([width - level - 4, level, depth - 1 - deep], [width - level, level + 1, depth - deep], Material.air);
  // From the gallery in the back to the roof.
  const hatch = Math.floor(width / 2) + 6;
  plot.fill([hatch - 1, height - 1, depth - 4], [hatch + 2, height, depth - 1], Material.air);
  plot.fill([hatch, level, depth - 1], [hatch + 1, height, depth], Material.concrete);
  plot.ladder(hatch, depth - 2, [0, 1], [level, height]);
}

function cutGates(plot: Plot, trim: Material): void {
  const { width, depth } = plot;
  const middle = Math.floor(width / 2);
  for (const back of [0, depth - 1]) {
    for (const along of [middle - 3, 12, width - 16]) {
      const wide = along === middle - 3 ? 6 : 4;
      plot.fill([along - 1, 0, back], [along + wide + 1, 7, back + 1], trim);
      plot.fill([along, 0, back], [along + wide, 6, back + 1], Material.air);
    }
  }
  const across = Math.floor(depth / 2) - 2;
  for (const along of [0, width - 1]) {
    plot.fill([along, 0, across], [along + 1, 6, across + 4], Material.air);
  }
}

/** Six columns as high as the house and what they carry. The steps under them are a block high each. */
function raisePortico(plot: Plot, trim: Material, height: number): void {
  const middle = Math.floor(plot.width / 2);
  plot.fill([middle - 17, -2, -7], [middle + 17, 0, 0], Material.stone);
  for (let column = 0; column < 6; column += 1) {
    const along = middle - 16 + column * 6;
    plot.fill([along, 0, -6], [along + 2, height, -4], column % 5 === 0 ? Material.core : trim);
  }
  plot.fill([middle - 17, height, -7], [middle + 17, height + 2, 1], trim);
  for (let layer = 0; layer < 6; layer += 1) {
    plot.fill(
      [middle - 16 + layer * 3, height + 2 + layer, -7],
      [middle + 16 - layer * 3, height + 3 + layer, 1],
      trim,
    );
  }
}
