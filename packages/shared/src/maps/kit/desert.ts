import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { climbTower } from "../buildings.ts";
import { scatter } from "../terrain.ts";
import { climb, cutDoors, layFoundation, STOREY } from "./house.ts";
import type { Plot } from "./plot.ts";

export type AdobeLook = {
  storeys: 1 | 2;
  walls: Material;
  /** Over the door. */
  awning: boolean;
};

/** Around a flat roof, high enough to kneel behind. */
const PARAPET = 2;
const WINDOW = { width: 2, height: 2, sill: 3, every: 6 } as const;

/** A house of mud bricks with a flat roof, which a ladder at its back leads up to. Any rocket makes a door in it. */
export function buildAdobe(plot: Plot, { storeys, walls, awning }: AdobeLook): void {
  const { width, depth } = plot;
  const top = storeys * STOREY;
  layFoundation(plot, Material.clay);
  plot.fill([0, 0, 0], [width, top + PARAPET, depth], walls);
  plot.fill([1, 0, 1], [width - 1, top + PARAPET, depth - 1], Material.air);
  for (let floor = 0; floor < top; floor += STOREY) {
    cutSlits(plot, floor);
  }
  cutDoors(plot);
  // One chest and nothing in the corners, where bots would get stuck.
  plot.fill([1, 0, Math.floor(depth / 2) - 1], [2, 2, Math.floor(depth / 2) + 2], Material.wood);
  for (let level = STOREY; level <= top; level += STOREY) {
    plot.fill([1, level - 1, 1], [width - 1, level, depth - 1], level === top ? walls : Material.wood);
  }
  if (storeys === 2) {
    climb(plot);
  }
  // The beams of the roof stick out of the wall.
  for (let along = 2; along < width - 1; along += 4) {
    plot.column(along, -1, [top - 2, top - 1], Material.wood);
  }
  const ladder = width - 4;
  plot.fill([ladder - 1, top, depth - 1], [ladder + 2, top + PARAPET, depth], Material.air);
  plot.ladder(ladder, depth, [0, -1], [0, top]);
  if (awning) {
    hangAwning(plot);
  }
}

function cutSlits(plot: Plot, floor: number): void {
  const { width, depth } = plot;
  const [low, high] = [floor + WINDOW.sill - 1, floor + WINDOW.sill - 1 + WINDOW.height];
  for (let along = 3; along < width - 5; along += WINDOW.every) {
    plot.fill([along, low, 0], [along + WINDOW.width, high, 1], Material.air);
    plot.fill([along, low, depth - 1], [along + WINDOW.width, high, depth], Material.air);
  }
  for (let back = 5; back < depth - 5; back += WINDOW.every) {
    for (const along of [0, width - 1]) {
      plot.fill([along, low, back], [along + 1, high, back + WINDOW.width], Material.air);
    }
  }
}

/** Two poles and a cloth, high enough to walk under. */
function hangAwning(plot: Plot): void {
  const [from, to] = [Math.floor(plot.width / 2), plot.width - 2];
  plot.fill([from, STOREY - 1, -5], [to, STOREY, 0], Material.cloth);
  for (const along of [from, to - 1]) {
    plot.column(along, -5, [0, STOREY - 1], Material.wood);
  }
}

/** Planks over an alley, from the roof of a house of so many storeys to the next. In blocks, without the houses. */
export function layPlanks(
  world: VoxelWorld,
  from: readonly [number, number],
  to: readonly [number, number],
  storeys: number,
): void {
  const roof = world.groundAt(...from) + storeys * STOREY;
  // The parapets of both are open there.
  const isAlongX = to[0] - from[0] > to[1] - from[1];
  const [overX, overZ] = isAlongX ? [1, 0] : [0, 1];
  world.fill(
    { from: [from[0] - overX, roof, from[1] - overZ], to: [to[0] + overX, roof + PARAPET, to[1] + overZ] },
    Material.air,
  );
  world.fill({ from: [from[0], roof - 1, from[1]], to: [to[0], roof, to[1]] }, Material.wood);
}

const TOWER = { size: 14, height: 32, lookout: 7, coreHeight: 10 } as const;

/** A square tower with a door to the south, stairs inside and a ladder outside in the north. `x` and `z` are its corner. */
export function buildWatchtower(world: VoxelWorld, x: number, z: number, walls: Material): void {
  const { size, height, lookout, coreHeight } = TOWER;
  const ground = world.groundAt(x + size / 2, z + size / 2);
  const top = ground + height;
  world.fill({ from: [x, ground - 5, z], to: [x + size, top, z + size] }, walls);
  world.fill(
    { from: [x + 1, ground - 5, z + 1], to: [x + size - 1, ground + coreHeight, z + size - 1] },
    Material.core,
  );
  world.fill({ from: [x + 2, ground, z + 2], to: [x + size - 2, top, z + size - 2] }, Material.air);
  climbTower(world, { x: x + 1, z: z + 1, width: size - 2, depth: size - 2 }, ground, top - lookout);
  world.fill({ from: [x + 5, ground, z + size - 2], to: [x + 9, ground + 6, z + size] }, Material.air);
  const [low, high] = [top - lookout + 2, top - 2];
  world.fill({ from: [x + 4, low, z], to: [x + size - 4, high, z + size] }, Material.air);
  world.fill({ from: [x, low, z + 4], to: [x + size, high, z + size - 4] }, Material.air);
  world.fill({ from: [x - 1, top, z - 1], to: [x + size + 1, top + 1, z + size + 1] }, walls);
  for (let along = -1; along < size; along += 4) {
    for (const [cornerX, cornerZ] of [
      [x + along, z - 1],
      [x + along, z + size - 1],
      [x - 1, z + along],
      [x + size - 1, z + along],
    ] as const) {
      world.fill({ from: [cornerX, top + 1, cornerZ], to: [cornerX + 2, top + 3, cornerZ + 2] }, walls);
    }
  }
  world.fill({ from: [x + 5, top - lookout, z], to: [x + 8, top - lookout + 5, z + 2] }, Material.air);
  world.addLadder({ x: x + 6, z: z - 1, wall: [0, 1], bottom: ground, top: top - lookout });
}

/** A hangar whose front and back are open, so wide that tanks drive through it, with a loft along one side. */
export function buildHangar(plot: Plot): void {
  const { width, depth } = plot;
  const [top, arch] = [12, 5];
  plot.fill([0, 0, 0], [width, top + arch + 1, depth], Material.air);
  plot.fill([0, -1, 0], [width, 0, depth], Material.concrete);
  for (const along of [0, width - 1]) {
    plot.fill([along, 0, 0], [along + 1, top, depth], Material.metal);
    for (let back = 0; back < depth; back += 6) {
      plot.fill([along, 0, back], [along + 1, top, back + 1], Material.core);
    }
  }
  for (let layer = 0; layer <= arch; layer += 1) {
    const inset = Math.round((layer / arch) ** 2 * (width / 2 - 4));
    const next = layer === arch ? width / 2 : Math.round(((layer + 1) / arch) ** 2 * (width / 2 - 4));
    for (const [from, to] of [
      [inset, Math.min(next + 1, width / 2)],
      [Math.max(width - next - 1, width / 2), width - inset],
    ] as const) {
      plot.fill([from, top + layer, 0], [to, top + layer + 1, depth], layer % 2 === 0 ? Material.metal : Material.rust);
    }
  }
  plot.fill([1, 6, 2], [7, 7, depth - 2], Material.wood);
  plot.fill([6, 7, 2], [7, 9, depth - 6], Material.metal);
  plot.column(6, depth - 3, [0, 6], Material.wood);
  plot.ladder(7, depth - 3, [-1, 0], [0, 7]);
  plot.fill([2, 0, 6], [6, 3, 10], Material.wood);
  plot.fill([width - 5, 0, 5], [width - 2, 2, 12], Material.metal);
}

export type Opening = readonly [from: number, to: number];

/** A wall of mud bricks around a town, in blocks, open where its gates and breaches are. One of its ways is 2 blocks. */
export function raiseTownWall(
  world: VoxelWorld,
  from: readonly [number, number],
  to: readonly [number, number],
  openings: readonly Opening[],
): void {
  const isAlongX = to[0] - from[0] > to[1] - from[1];
  const [start, end] = isAlongX ? [from[0], to[0]] : [from[1], to[1]];
  for (let along = start; along < end; along += 1) {
    if (!openings.some(([first, last]) => along >= first && along < last)) {
      const [x, z] = isAlongX ? [along, from[1]] : [from[0], along];
      const [endX, endZ] = isAlongX ? [along + 1, to[1]] : [to[0], along + 1];
      const ground = world.groundAt(x, z);
      world.fill({ from: [x, ground, z], to: [endX, ground + wallHeightAt(along), endZ] }, Material.clay);
    }
  }
}

/** With battlements, and lower where it crumbles. */
function wallHeightAt(along: number): number {
  const crumbled = scatter(along >> 3, 7) % 5 === 0 ? 1 : 0;
  return (along % 4 < 2 ? 9 : 8) - crumbled;
}

/** Cloths across a street in stripes, over the stalls. In blocks. */
export function coverSouk(world: VoxelWorld, from: readonly [number, number], to: readonly [number, number]): void {
  const up = world.groundAt(...from) + STOREY + 1;
  for (let x = from[0]; x < to[0]; x += 5) {
    world.fill({ from: [x, up - 1, from[1]], to: [x + 1, up, to[1]] }, Material.wood);
    if (scatter(x, 3) % 4 !== 0) {
      world.fill({ from: [x, up, from[1]], to: [x + 3, up + 1, to[1]] }, Material.cloth);
    }
  }
}
