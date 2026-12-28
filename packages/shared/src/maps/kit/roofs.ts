import { Material } from "#/world/material.ts";

import type { Plot } from "./plot.ts";

export const Roof = { flat: 0, gable: 1, low: 2, mansard: 3, hip: 4 } as const;
export type Roof = (typeof Roof)[keyof typeof Roof];

export type RoofLook = {
  roof: Roof;
  tiles: Material /** What its gables and its parapet are made of. */;
  walls: Material;
};

/** Puts a roof on walls of this height. Returns how high the whole building is, in blocks. */
export function raiseRoof(plot: Plot, look: RoofLook, top: number): number {
  switch (look.roof) {
    case Roof.flat:
      return raiseParapet(plot, look, top);
    case Roof.gable:
      return raisePitch(plot, look, top, 1);
    case Roof.low:
      return raisePitch(plot, look, top, 2);
    case Roof.mansard:
      return raiseMansard(plot, look, top);
    case Roof.hip:
      return raiseHip(plot, look, top);
  }
}

function raiseParapet(plot: Plot, { walls, tiles }: RoofLook, top: number): number {
  const { width, depth } = plot;
  plot.fill([0, top, 0], [width, top + 2, depth], walls);
  plot.fill([0, top + 1, -1], [width, top + 2, 0], walls);
  plot.fill([1, top, 1], [width - 1, top + 2, depth - 1], Material.air);
  plot.fill([1, top - 1, 1], [width - 1, top, depth - 1], tiles);
  // Two chimneys, to kneel behind.
  for (const [along, back] of [
    [3, Math.floor(depth / 2)],
    [width - 9, Math.floor(depth / 2) + 2],
  ] as const) {
    plot.fill([along, top, back], [along + 3, top + 3, back + 2], Material.brick);
  }
  return top + 4;
}

/** Its ridge runs along the front. It rises a block every `run` blocks. */
function raisePitch(plot: Plot, { walls, tiles }: RoofLook, top: number, run: 1 | 2): number {
  const { width, depth } = plot;
  const layers = Math.ceil((depth + 2) / 2 / run);
  for (let layer = 0; layer < layers; layer += 1) {
    const [front, behind] = [layer * run - 1, depth + 1 - layer * run];
    const up = top + layer;
    if (front + run < behind - run) {
      plot.fill([0, up, front + run], [1, up + 1, behind - run], walls);
      plot.fill([width - 1, up, front + run], [width, up + 1, behind - run], walls);
    }
    plot.fill([0, up, front], [width, up + 1, Math.min(front + run + 1, behind)], tiles);
    plot.fill([0, up, Math.max(behind - run - 1, front)], [width, up + 1, behind], tiles);
  }
  const along = plot.seed % 2 === 0 ? 3 : width - 5;
  plot.fill(
    [along, top, Math.floor(depth / 2)],
    [along + 2, top + layers + 3, Math.floor(depth / 2) + 2],
    Material.brick,
  );
  return top + layers + 4;
}

const MANSARD = { layers: 6, every: 6 } as const;

/** Steep on all sides, with a row of windows that stand out from it, and flat on top. */
function raiseMansard(plot: Plot, { tiles, walls }: RoofLook, top: number): number {
  const { width, depth } = plot;
  const { layers, every } = MANSARD;
  for (let layer = 0; layer < layers; layer += 1) {
    const inset = Math.floor(layer / 2);
    plot.fill([0, top + layer, inset], [width, top + layer + 1, depth - inset], tiles);
    plot.fill([1, top + layer, inset + 1], [width - 1, top + layer + 1, depth - inset - 1], Material.air);
  }
  const inset = layers / 2;
  plot.fill([0, top + layers, inset], [width, top + layers + 1, depth - inset], Material.slate);
  for (let along = 3; along < width - 5; along += every) {
    for (const [from, to, face] of [
      [0, inset + 1, 0],
      [depth - inset - 1, depth, depth - 1],
    ] as const) {
      plot.fill([along - 1, top + 1, from], [along + 3, top + 5, to], walls);
      plot.fill([along, top + 1, from], [along + 2, top + 4, to], Material.air);
      plot.fill([along - 1, top + 5, face], [along + 3, top + 6, face + 1], tiles);
    }
  }
  for (const along of [2, width - 4]) {
    plot.fill(
      [along, top + layers, Math.floor(depth / 2)],
      [along + 2, top + layers + 4, Math.floor(depth / 2) + 4],
      Material.brick,
    );
  }
  return top + layers + 5;
}

/** It slopes to every side. */
function raiseHip(plot: Plot, { tiles }: RoofLook, top: number): number {
  const { width, depth } = plot;
  const layers = Math.ceil((Math.min(width, depth) + 2) / 4);
  for (let layer = 0; layer < layers; layer += 1) {
    const inset = layer * 2 - 1;
    plot.fill([inset, top + layer, inset], [width - inset, top + layer + 1, depth - inset], tiles);
    if (width - inset * 2 > 6 && depth - inset * 2 > 6 && layer < layers - 1) {
      plot.fill(
        [inset + 3, top + layer, inset + 3],
        [width - inset - 3, top + layer + 1, depth - inset - 3],
        Material.air,
      );
    }
  }
  return top + layers + 1;
}
