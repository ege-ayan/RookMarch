import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import type { FlatPlace } from "../game-map.ts";
import { BLOCKS } from "../layout.ts";
import { scatter } from "../terrain.ts";
import { stations } from "./along.ts";
import type { Plot } from "./plot.ts";

/** What the Romans left. Places are in metres. */

/** All in blocks. */
const ARCH = { every: 14, pier: 3, thick: 4 } as const;

/** Arches from place to place, all of the same height above the bottom of the world. Some have fallen. */
export function buildAqueduct(world: VoxelWorld, places: readonly FlatPlace[], top: number): void {
  let index = 0;
  for (const { x, z, ahead } of stations(places, 1 / BLOCKS)) {
    const [blockX, blockZ] = [Math.floor(x * BLOCKS), Math.floor(z * BLOCKS)];
    const ground = world.groundAt(blockX, blockZ);
    const [from, to] = archAt(index, ground, top);
    const [spanX, spanZ] = Math.abs(ahead[0]) > 0.5 ? [1, ARCH.thick] : [ARCH.thick, 1];
    world.fill({ from: [blockX, from, blockZ], to: [blockX + spanX, to, blockZ + spanZ] }, Material.stone);
    index += 1;
  }
}

/** From where to where the stones reach at one place along the arches. */
function archAt(index: number, ground: number, top: number): readonly [from: number, to: number] {
  const [bay, within] = [Math.floor(index / ARCH.every), index % ARCH.every];
  const isPier = within < ARCH.pier;
  if (scatter(bay, 5) % 5 === 0) {
    const rest = scatter(index, bay) % 4;
    return isPier ? [ground - 2, ground + 7 + rest] : [ground, ground + rest];
  }
  if (isPier) {
    return [ground - 2, top];
  }
  // An arch is lowest at its piers.
  const fromPier = Math.min(within - ARCH.pier, ARCH.every - 1 - within);
  return [Math.max(ground, top - 3 - Math.max(0, 3 - fromPier)), top];
}

/** Columns around a floor that lies a step over the ground. A third of them still stand to their full height. */
export function buildTemple(plot: Plot): void {
  const { width, depth } = plot;
  plot.fill([-2, -4, -2], [width + 2, 1, depth + 2], Material.stone);
  plot.fill([0, 1, 0], [width, 2, depth], Material.whitewash);
  for (let along = 1; along < width - 1; along += 6) {
    raiseTempleColumn(plot, along, 1);
    raiseTempleColumn(plot, along, depth - 3);
  }
  for (let back = 7; back < depth - 6; back += 6) {
    raiseTempleColumn(plot, 1, back);
    raiseTempleColumn(plot, width - 3, back);
  }
}

function raiseTempleColumn(plot: Plot, along: number, back: number): void {
  const luck = scatter(plot.seed + along, back);
  plot.fill([along - 1, 2, back - 1], [along + 3, 3, back + 3], Material.whitewash);
  if (luck % 3 === 0) {
    plot.fill([along, 2, back], [along + 2, 16, back + 2], Material.core);
    plot.fill([along - 1, 16, back - 1], [along + 4, 18, back + 3], Material.whitewash);
  } else {
    plot.fill([along, 2, back], [along + 2, 4 + ((luck >>> 4) % 8), back + 2], Material.whitewash);
  }
}

/** From its stage to its first row and to its outside, in blocks. */
const SEATS = { from: 14, to: 36, rows: 10 } as const;

/** Half a ring of stone steps that opens to the south. `x` and `z` are the middle of its stage. */
export function buildTheatre(world: VoxelWorld, [x, z]: FlatPlace): void {
  const [middleX, middleZ] = [x * BLOCKS, z * BLOCKS];
  const ground = world.groundAt(middleX, middleZ);
  for (let south = -SEATS.to; south < 4; south += 1) {
    for (let east = -SEATS.to; east <= SEATS.to; east += 1) {
      const away = Math.hypot(east, south);
      if (away < SEATS.to) {
        const [blockX, blockZ] = [middleX + east, middleZ + south];
        const crumbled = scatter(blockX >> 2, blockZ >> 2) % 6 === 0 ? 1 : 0;
        const high = Math.max(0, seatsAt(away, east, south) - crumbled);
        const stone = high % 3 === 2 ? Material.whitewash : Material.stone;
        world.fill({ from: [blockX, ground - 3, blockZ], to: [blockX + 1, ground + high, blockZ + 1] }, stone);
      }
    }
  }
}

/** How high the steps are there. Three aisles lead up without a jump. */
function seatsAt(away: number, east: number, south: number): number {
  if (away < SEATS.from) {
    return 0;
  }
  const row = Math.floor((away - SEATS.from) / 2) + 1;
  const isAisle = Math.abs(east) < 2 || Math.abs(Math.abs(east) - Math.abs(south)) < 2;
  return Math.min(row, SEATS.rows) + (isAisle || row % 2 === 0 ? 0 : 1);
}
