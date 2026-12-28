import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import type { FlatPlace } from "../game-map.ts";
import { scatter } from "../terrain.ts";
import type { Plot } from "./plot.ts";

/** Buildings of a cold country with much wood and a frozen river. All sizes are in blocks. */

/** A platform over the trees on four legs, 10 blocks wide and deep, with a ladder on two of its sides. */
export function buildLookout(plot: Plot): void {
  const { width, depth } = plot;
  const [floor, top] = [16, 22];
  for (const along of [0, width - 2]) {
    for (const back of [0, depth - 2]) {
      plot.fill([along, 0, back], [along + 2, top, back + 2], Material.wood);
    }
  }
  for (const up of [5, 11]) {
    plot.fill([0, up, 0], [width, up + 1, 1], Material.wood);
    plot.fill([0, up, depth - 1], [width, up + 1, depth], Material.wood);
  }
  plot.fill([0, floor - 1, 0], [width, floor, depth], Material.wood);
  plot.fill([0, floor, 0], [width, floor + 2, depth], Material.wood);
  plot.fill([1, floor, 1], [width - 1, floor + 2, depth - 1], Material.air);
  plot.fill([-1, top, -1], [width + 1, top + 1, depth + 1], Material.wood);
  plot.fill([2, top + 1, 2], [width - 2, top + 2, depth - 2], Material.slate);
  const middle = width / 2;
  for (const [back, way] of [
    [0, 1],
    [depth - 1, -1],
  ] as const) {
    plot.column(middle, back, [0, floor], Material.wood);
    plot.fill([middle - 1, floor, back], [middle + 2, floor + 2, back + 1], Material.air);
    plot.ladder(middle, back - way, [0, way], [0, floor]);
  }
}

/**
 * A river barge that is frozen in, 14 blocks wide and 48 long. Its side has burst: whoever crosses the ice can
 * go through its hold, and ladders lead on deck.
 */
export function buildBarge(plot: Plot): void {
  const { width, depth } = plot;
  const deck = 6;
  for (let layer = 0; layer < deck; layer += 1) {
    const [bow, material] = [Math.max(0, 5 - layer), layer < 2 ? Material.rust : Material.metal];
    plot.fill([0, layer, bow], [width, layer + 1, depth], material);
  }
  for (const along of [0, width - 3]) {
    plot.fill([along, 0, 0], [along + 3, deck, 3], Material.air);
  }
  plot.fill([1, 0, 6], [width - 1, deck, depth - 2], Material.air);
  plot.fill([0, deck - 1, 5], [width, deck, depth], Material.wood);
  // The hatch over the hold, with a stair of crates below it.
  plot.fill([4, deck - 1, 12], [width - 4, deck, 27], Material.air);
  plot.fill([4, 0, 12], [width - 4, 2, 14], Material.wood);
  plot.fill([4, 0, 10], [width - 4, 4, 12], Material.wood);
  plot.fill([2, 0, 34], [5, 3, 38], Material.wood);
  plot.fill([8, 0, 36], [12, 2, 40], Material.rust);
  for (const along of [0, width - 1]) {
    plot.fill([along, 0, 19], [along + 1, 5, 25], Material.air);
    plot.fill([along, deck, 5], [along + 1, deck + 1, depth], Material.metal);
    plot.fill([along, deck, 29], [along + 1, deck + 1, 32], Material.air);
  }
  plot.ladder(-1, 30, [1, 0], [0, deck]);
  plot.ladder(width, 30, [-1, 0], [0, deck]);
  // The wheelhouse.
  plot.fill([3, deck, 36], [width - 3, deck + 6, 45], Material.wood);
  plot.fill([4, deck, 37], [width - 4, deck + 5, 44], Material.air);
  plot.fill([4, deck + 2, 36], [width - 4, deck + 4, 37], Material.air);
  plot.fill([3, deck + 2, 38], [width - 3, deck + 4, 43], Material.air);
  plot.fill([5, deck, 44], [9, deck + 5, 45], Material.air);
  plot.fill([2, deck + 6, 35], [width - 2, deck + 7, 46], Material.slate);
}

/** A roof on posts along the whole front of a plot, over a platform that is two blocks high. */
export function buildPlatform(plot: Plot): void {
  const { width, depth } = plot;
  plot.fill([0, -1, 0], [width, 2, depth], Material.concrete);
  for (const along of [-1, width]) {
    plot.fill([along, -1, 0], [along + 1, 1, depth], Material.concrete);
  }
  for (let along = 3; along < width; along += 10) {
    plot.fill([along, 2, 4], [along + 1, 8, 5], Material.metal);
    plot.fill([along + 4, 7, 4], [along + 5, 8, 5], Material.lamp);
  }
  plot.fill([0, 8, 1], [width, 9, depth], Material.slate);
}

/** Slabs that the river has pushed up, from one place to another. High enough to stand behind here and there. */
export function raiseIceRidge(world: VoxelWorld, from: FlatPlace, to: FlatPlace): void {
  const steps = Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]));
  for (let step = 0; step < steps; step += 1) {
    const [x, z] = [0, 1].map((axis) => {
      const [start = 0, end = 0] = [from[axis], to[axis]];
      return Math.round(start + ((end - start) * step) / steps);
    });
    const [column, row] = [x ?? 0, z ?? 0];
    const height = [4, 2, 5, 2, 0, 4][scatter(step >> 2, column >> 4) % 6] ?? 0;
    const ground = world.groundAt(column, row);
    const wide = 2 + (scatter(column, row) % 2);
    const material = step % 5 === 0 ? Material.snow : Material.ice;
    world.fill({ from: [column, ground, row], to: [column + wide, ground + height, row + wide] }, material);
  }
}
