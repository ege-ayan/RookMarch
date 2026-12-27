import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { climbTower, hangLamp } from "../buildings.ts";
import type { FlatPlace } from "../game-map.ts";
import { scatter } from "../terrain.ts";
import { layFoundation, raiseGable, STOREY } from "./house.ts";
import type { Plot } from "./plot.ts";

/** Buildings of a cold country with much wood and a frozen river. All sizes are in blocks. */

const GATE = { width: 32, depth: 14, pier: 8, arch: 11, room: 14, roof: 22 } as const;

/**
 * A tower over a road that runs from north to south. Tanks pass below, stairs in both piers lead to the room
 * over the arch, and so does a ladder on each side. `x` and `z` are its north-western corner.
 */
export function buildGateTower(world: VoxelWorld, x: number, z: number): void {
  const { width, depth, pier, arch, room, roof } = GATE;
  const ground = world.groundAt(x + width / 2, z + depth / 2);
  const fill = (from: readonly [number, number, number], to: readonly [number, number, number], material: Material) => {
    world.fill(
      { from: [x + from[0], ground + from[1], z + from[2]], to: [x + to[0], ground + to[1], z + to[2]] },
      material,
    );
  };
  for (const start of [0, width - pier]) {
    fill([start, -5, 0], [start + pier, room, depth], Material.stone);
    fill([start, 0, 0], [start + pier, 1, depth], Material.core);
    for (const back of [0, depth - 1]) {
      fill([start, 0, back], [start + 1, room, back + 1], Material.core);
      fill([start + pier - 1, 0, back], [start + pier, room, back + 1], Material.core);
    }
    fill([start + 1, 0, 1], [start + pier - 1, room, depth - 1], Material.air);
    climbTower(world, { x: x + start, z, width: pier, depth }, ground, ground + room);
  }
  fill([pier, arch, 0], [width - pier, room, depth], Material.stone);
  fill([pier, arch - 2, 0], [pier + 1, arch, depth], Material.stone);
  fill([width - pier - 1, arch - 2, 0], [width - pier, arch, depth], Material.stone);
  fill([0, room, 0], [width, roof, depth], Material.plaster);
  for (const along of [0, 7, 15, 16, 24, width - 1]) {
    fill([along, room, 0], [along + 1, roof, depth], Material.wood);
  }
  fill([0, roof - 1, 0], [width, roof, depth], Material.wood);
  fill([1, room, 1], [width - 1, roof - 1, depth - 1], Material.air);
  for (const along of [3, 10, 19, 26]) {
    fill([along, room + 2, 0], [along + 3, room + 4, depth], Material.air);
  }
  fill([0, room + 2, 5], [width, room + 4, 9], Material.air);
  // Each pier has its door on another side, so that neither team has the shorter way in.
  fill([2, 0, 0], [6, 6, 1], Material.air);
  fill([width - 6, 0, depth - 1], [width - 2, 6, depth], Material.air);
  fill([3, room, depth - 1], [6, room + 5, depth], Material.air);
  fill([width - 6, room, 0], [width - 3, room + 5, 1], Material.air);
  world.addLadder({ x: x + 4, z: z + depth, wall: [0, -1], bottom: ground, top: ground + room });
  world.addLadder({ x: x + width - 5, z: z - 1, wall: [0, 1], bottom: ground, top: ground + room });
  for (let layer = 0; layer * 2 < depth + 2; layer += 1) {
    fill(
      [layer - 1, roof + layer, layer - 1],
      [width + 1 - layer, roof + layer + 1, depth + 1 - layer],
      Material.slate,
    );
  }
  const lantern = [width / 2 - 3, roof + 7, depth / 2 - 3] as const;
  fill(lantern, [lantern[0] + 6, lantern[1] + 5, lantern[2] + 6], Material.wood);
  fill([lantern[0] + 1, lantern[1] + 2, lantern[2]], [lantern[0] + 5, lantern[1] + 4, lantern[2] + 6], Material.lamp);
  fill(
    [lantern[0] - 1, lantern[1] + 5, lantern[2] - 1],
    [lantern[0] + 7, lantern[1] + 6, lantern[2] + 7],
    Material.slate,
  );
  fill(
    [lantern[0] + 1, lantern[1] + 6, lantern[2] + 1],
    [lantern[0] + 5, lantern[1] + 8, lantern[2] + 5],
    Material.slate,
  );
  hangLamp(world, [x + width / 2 - 1, ground + arch - 1, z + 3]);
  hangLamp(world, [x + width / 2, ground + arch - 1, z + depth - 4]);
}

/** A long roof on posts over a saw and its logs, open along both sides, with a loft at its right end. */
export function buildSawmill(plot: Plot): void {
  const { width, depth } = plot;
  const top = 10;
  layFoundation(plot, Material.mud);
  for (let along = 0; along < width; along += 9) {
    for (const back of [0, depth - 1]) {
      plot.fill([along, 0, back], [along + 1, top, back + 1], Material.wood);
    }
  }
  plot.fill([0, 0, 0], [1, top, depth], Material.wood);
  plot.fill([0, 0, 8], [1, 6, 13], Material.air);
  plot.fill([width - 1, 0, 0], [width, top, depth], Material.wood);
  plot.fill([width - 1, 0, 4], [width, 6, 8], Material.air);
  plot.fill([0, top - 1, 0], [width, top, 1], Material.wood);
  plot.fill([0, top - 1, depth - 1], [width, top, depth], Material.wood);
  // The bench with its blade, and a log that is half cut.
  plot.fill([9, 0, 9], [21, 2, 12], Material.metal);
  plot.fill([15, 2, 10], [18, 4, 11], Material.rust);
  plot.fill([9, 2, 9], [15, 3, 11], Material.wood);
  plot.fill([3, 0, 2], [7, 2, 5], Material.wood);
  plot.fill([24, 0, depth - 5], [28, 3, depth - 2], Material.hay);
  const loft = width - 11;
  plot.fill([loft, STOREY, 1], [width - 1, STOREY + 1, depth - 1], Material.wood);
  plot.column(loft, 6, [0, STOREY], Material.wood);
  plot.ladder(loft - 1, 6, [1, 0], [0, STOREY + 1]);
  plot.fill([width - 1, STOREY + 3, 8], [width, STOREY + 5, 14], Material.air);
  raiseGable(plot, { walls: Material.wood, roof: Material.slate }, top);
}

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

/** How deep the floor of a bunker lies, and how high its roof is over the ground. */
const DUG = { floor: -2, roof: 4 } as const;

/** Logs and earth over a hole in the ground, 14 blocks wide and 12 deep. A slit looks out of its front. */
export function digLogBunker(plot: Plot): void {
  const { width, depth } = plot;
  const { floor, roof } = DUG;
  plot.fill([0, floor - 1, 0], [width, roof, depth], Material.wood);
  plot.fill([1, floor, 1], [width - 1, roof, depth - 1], Material.air);
  plot.fill([0, roof, 0], [width, roof + 1, depth], Material.wood);
  plot.fill([1, roof + 1, 1], [width - 1, roof + 2, depth - 1], Material.snow);
  plot.fill([2, 0, 0], [width - 2, 2, 1], Material.air);
  plot.fill([-2, 0, 1], [0, 2, depth - 1], Material.snow);
  plot.fill([width, 0, 1], [width + 2, 2, depth - 1], Material.snow);
  // Two steps lead down through the back, as wide as a door.
  const door = Math.floor(width / 2) - 2;
  plot.fill([door, floor, depth - 1], [door + 4, roof, depth], Material.air);
  plot.fill([door, floor, depth - 1], [door + 4, floor + 1, depth + 1], Material.wood);
  plot.fill([door, 0, depth], [door + 4, roof + 2, depth + 2], Material.air);
  plot.fill([door, floor + 1, depth], [door + 4, 0, depth + 1], Material.air);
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
