import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import type { FlatPlace } from "../game-map.ts";
import { buildHall } from "../kit/halls.ts";
import { bite, layFoundation, STOREY } from "../kit/house.ts";
import { disc } from "../kit/landmarks.ts";
import type { Rect } from "../kit/lines.ts";
import { Front, type Plot, plotOf } from "../kit/plot.ts";
import { heapRubble } from "../kit/props.ts";
import { BLOCKS } from "../layout.ts";
import { scatter } from "../terrain.ts";

/** What Berlin is known by, as it stood in the last days of the war. Without a single sign of those who had ruled it. */

const HEIGHT = 24;

/** The parliament: a hall within a hall, towers at its corners and the ribs of a burnt dome over it. */
export function buildReichstag(world: VoxelWorld, lot: Rect): void {
  const plot = plotOf(world, lot, Front.west);
  const { width, depth } = plot;
  buildHall(plot, {
    walls: Material.stone,
    trim: Material.ash,
    floor: Material.concrete,
    height: HEIGHT,
    hasPortico: true,
    hits: 5,
  });
  layPlenary(plot);
  for (const along of [-2, width - 14]) {
    for (const back of [-2, depth - 14]) {
      raiseCorner(plot, along, back);
    }
  }
  raiseRibs(plot);
  for (const [along, back, reach] of [
    [22, 0, 6],
    [width - 30, 0, 7],
    [width, 40, 6],
    [14, depth, 7],
  ] as const) {
    bite(plot, [along, HEIGHT - 5, back], reach);
    heapRubble(plot, [along, back === 0 ? -4 : back], 5);
  }
}

/** Where the members sat: walls with six doors around it, and rows that rise to the back. */
function layPlenary(plot: Plot): void {
  const { width, depth } = plot;
  const [from, to] = [width / 2 - 26, width / 2 + 26];
  const [front, back] = [24, depth - 20];
  for (const [start, end] of [
    [
      [from, 0, front],
      [to, 14, front + 1],
    ],
    [
      [from, 0, back],
      [to, 14, back + 1],
    ],
    [
      [from, 0, front],
      [from + 1, 14, back],
    ],
    [
      [to - 1, 0, front],
      [to, 14, back],
    ],
  ] as const) {
    plot.fill(start, end, Material.plaster);
  }
  for (const along of [from + 8, width / 2 - 3, to - 14]) {
    plot.fill([along, 0, front], [along + 6, 6, front + 1], Material.air);
    plot.fill([along, 0, back], [along + 6, 6, back + 1], Material.air);
  }
  for (const along of [from, to - 1]) {
    plot.fill([along, 0, 40], [along + 1, 6, 46], Material.air);
  }
  for (let row = 0; row < 4; row += 1) {
    const deep = front + 12 + row * 4;
    for (const [start, end] of [
      [from + 6, width / 2 - 4],
      [width / 2 + 4, to - 6],
    ] as const) {
      plot.fill([start, 0, deep], [end, 1 + (row % 2), deep + 1], Material.wood);
    }
  }
}

function raiseCorner(plot: Plot, along: number, back: number): void {
  const [size, top] = [16, HEIGHT + 10];
  plot.fill([along, HEIGHT - 2, back], [along + size, top, back + size], Material.stone);
  plot.fill([along + 1, HEIGHT, back + 1], [along + size - 1, top - 1, back + size - 1], Material.air);
  for (const step of [3, 10]) {
    plot.fill([along + step, HEIGHT + 3, back], [along + step + 3, top - 3, back + size], Material.air);
    plot.fill([along, HEIGHT + 3, back + step], [along + size, top - 3, back + step + 3], Material.air);
  }
  plot.fill([along - 1, top - 1, back - 1], [along + size + 1, top, back + size + 1], Material.ash);
  if (scatter(along, back) % 2 === 0) {
    bite(plot, [along + 8, top, back + 8], 7);
  }
}

/** The glass has melted, the steel has not. */
function raiseRibs(plot: Plot): void {
  const { width, depth } = plot;
  const [middle, deep, half] = [width / 2, depth / 2, 14];
  plot.fill([middle - half, HEIGHT, deep - half], [middle + half, HEIGHT + 3, deep + half], Material.stone);
  plot.fill(
    [middle - half + 1, HEIGHT - 1, deep - half + 1],
    [middle + half - 1, HEIGHT + 3, deep + half - 1],
    Material.air,
  );
  for (let layer = 0; layer < 14; layer += 1) {
    const reach = Math.round(half * Math.sqrt(1 - (layer / 15) ** 2)) - 1;
    const up = HEIGHT + 3 + layer;
    for (let rib = -reach; rib <= reach; rib += 1) {
      const isRib = rib % 5 === 0 || Math.abs(rib) === reach || layer % 5 === 4;
      if (isRib && scatter(rib + 50, layer) % 9 !== 0) {
        plot.column(middle + rib, deep - reach, [up, up + 1], Material.rust);
        plot.column(middle + rib, deep + reach, [up, up + 1], Material.rust);
        plot.column(middle - reach, deep + rib, [up, up + 1], Material.rust);
        plot.column(middle + reach, deep + rib, [up, up + 1], Material.rust);
      }
    }
  }
}

/** Five ways between two rows of columns, the widest for tanks, and four horses of copper on top. */
export function buildGate(world: VoxelWorld, lot: Rect): void {
  const plot = plotOf(world, lot, Front.west);
  const { width, depth } = plot;
  const [top, attic] = [20, 26];
  layFoundation(plot, Material.stone);
  const middle = width / 2;
  // Walls between the ways. The one in the middle is 7 metres wide.
  for (const along of [0, 13, 28, 47, 62, width - 5]) {
    plot.fill([along, 0, 3], [along + 3, top, depth - 3], Material.whitewash);
    plot.fill([along, 0, 4], [along + 2, 8, depth - 4], Material.core);
    for (const back of [0, depth - 3]) {
      plot.fill([along, 0, back], [along + 3, 1, back + 3], Material.stone);
      plot.fill([along, 1, back], [along + 3, top, back + 3], Material.whitewash);
    }
  }
  plot.fill([-1, top, -1], [width + 1, top + 2, depth + 1], Material.stone);
  plot.fill([0, top + 2, 0], [width, attic, depth], Material.whitewash);
  plot.fill([12, attic, 1], [width - 12, attic + 3, depth - 1], Material.stone);
  // A lower wing on both sides, where the guards had their rooms.
  for (const [from, to] of [
    [-14, -1],
    [width + 1, width + 14],
  ] as const) {
    plot.fill([from, -1, 0], [to, 12, depth], Material.whitewash);
    plot.fill([from + 1, 0, 1], [to - 1, 11, depth - 1], Material.air);
    plot.fill([from + 4, 0, 0], [from + 9, 7, depth], Material.air);
    plot.fill([from, 12, -1], [to, 13, depth + 1], Material.stone);
  }
  for (const along of [middle - 8, middle - 4, middle + 2, middle + 6]) {
    plot.fill([along, attic + 3, 2], [along + 2, attic + 6, 7], Material.copper);
    plot.fill([along, attic + 6, 1], [along + 2, attic + 8, 3], Material.copper);
  }
  plot.fill([middle - 3, attic + 3, 8], [middle + 3, attic + 6, 11], Material.copper);
  plot.fill([middle - 1, attic + 6, 8], [middle + 1, attic + 11, 10], Material.copper);
  bite(plot, [10, attic, 6], 5);
  bite(plot, [width - 18, top + 3, 0], 4);
}

/** A round hall of columns, a shaft of three drums over it, and an angel of gold that everybody can see. */
export function buildVictoryColumn(world: VoxelWorld, [x, z]: FlatPlace): void {
  const middle = [x * BLOCKS, z * BLOCKS] as const;
  const ground = world.groundAt(...middle);
  disc(world, middle, 13, [ground - 3, ground + 1], Material.stone);
  disc(world, middle, 11, [ground, ground + 2], Material.stone);
  disc(world, middle, 9, [ground + 2, ground + 12], Material.stone);
  disc(world, middle, 8, [ground + 2, ground + 11], Material.air);
  for (const [east, south] of [
    [10, 4],
    [4, 10],
  ] as const) {
    world.fill(
      {
        from: [middle[0] - east, ground + 2, middle[1] - south],
        to: [middle[0] + east, ground + 9, middle[1] + south],
      },
      Material.air,
    );
  }
  disc(world, middle, 10, [ground + 12, ground + 14], Material.stone);
  disc(world, middle, 4, [ground, ground + 20], Material.core);
  for (const [index, reach] of [4, 4, 3].entries()) {
    const up = ground + 14 + index * 11;
    disc(world, middle, reach, [up, up + 10], Material.ochre);
    disc(world, middle, reach + 1, [up + 10, up + 11], Material.wheat);
  }
  const top = ground + 47;
  disc(world, middle, 3, [top, top + 2], Material.stone);
  const gold = (from: readonly [number, number, number], to: readonly [number, number, number]): void => {
    world.fill(
      {
        from: [middle[0] + from[0], top + 2 + from[1], middle[1] + from[2]],
        to: [middle[0] + to[0], top + 2 + to[1], middle[1] + to[2]],
      },
      Material.wheat,
    );
  };
  gold([-1, 0, -1], [1, 7, 1]);
  gold([-6, 3, 0], [6, 6, 1]);
  gold([-5, 6, 0], [-3, 8, 1]);
  gold([3, 6, 0], [5, 8, 1]);
  gold([1, 6, -3], [2, 7, 1]);
}

/** Concrete that no shell gets through: a door on each side, stairs along its walls and a roof to shoot from. */
export function buildFlakTower(world: VoxelWorld, lot: Rect): void {
  const plot = plotOf(world, lot, Front.east);
  const { width, depth } = plot;
  const [wall, floors] = [4, 5];
  const top = floors * STOREY;
  layFoundation(plot, Material.concrete);
  plot.fill([0, 0, 0], [width, top, depth], Material.concrete);
  plot.fill([1, 0, 1], [width - 1, top - 1, depth - 1], Material.core);
  plot.fill([wall, 0, wall], [width - wall, top - 2, depth - wall], Material.air);
  for (let floor = 1; floor < floors; floor += 1) {
    const level = floor * STOREY;
    plot.fill([wall, level - 1, wall], [width - wall, level, depth - wall], Material.concrete);
    for (let along = 12; along < width - 12; along += 12) {
      plot.fill([along, level + 2, 0], [along + 3, level + 4, depth], Material.air);
      plot.fill([0, level + 2, along], [width, level + 4, along + 3], Material.air);
    }
  }
  plot.fill([width / 2 - 1, 0, wall], [width / 2 + 1, top - 2, depth / 2 - 6], Material.concrete);
  plot.fill([width / 2 - 1, 0, depth / 2 + 6], [width / 2 + 1, top - 2, depth - wall], Material.concrete);
  for (const back of [0, depth - wall]) {
    plot.fill([width / 2 - 9, 0, back], [width / 2 - 4, 6, back + wall], Material.air);
  }
  for (const along of [0, width - wall]) {
    plot.fill([along, 0, depth / 2 - 3], [along + wall, 6, depth / 2 + 3], Material.air);
  }
  climbFlakTower(plot, { wall, floors, top });
  // The balcony for the light guns, and a parapet around the roof.
  plot.fill([-4, top - 7, -4], [width + 4, top - 6, depth + 4], Material.concrete);
  plot.fill([0, top - 6, 0], [width, top, depth], Material.concrete);
  plot.fill([wall, top - 6, wall], [width - wall, top - 2, depth - wall], Material.air);
  plot.fill([0, top, 0], [width, top + 2, depth], Material.concrete);
  plot.fill([1, top, 1], [width - 1, top + 2, depth - 1], Material.air);
  for (const along of [6, width - 14]) {
    for (const back of [6, depth - 14]) {
      plot.fill([along, top, back], [along + 8, top + 3, back + 8], Material.concrete);
      plot.fill([along + 1, top + 1, back + 1], [along + 7, top + 3, back + 7], Material.air);
      plot.fill([along + 3, top + 1, back + 3], [along + 5, top + 4, back + 5], Material.metal);
    }
  }
  climbFlakTower(plot, { wall, floors, top });
}

type Tower = { wall: number; floors: number; top: number };

function climbFlakTower(plot: Plot, { wall, floors }: Tower): void {
  const { width } = plot;
  for (let floor = 0; floor < floors; floor += 1) {
    const level = floor * STOREY;
    // Along the front wall, in turns to the right and to the left.
    const isRight = floor % 2 === 0;
    for (let step = 0; step < STOREY; step += 1) {
      const along = isRight ? wall + 6 + step : width - wall - 7 - step;
      plot.fill([along, level, wall], [along + 1, level + step + 1, wall + 4], Material.concrete);
      plot.fill([along, level + step + 1, wall], [along + 1, level + STOREY + 4, wall + 4], Material.air);
    }
    const clear = isRight ? [wall + 4, wall + 6] : [width - wall - 6, width - wall - 4];
    plot.fill([clear[0] ?? 0, level, wall], [clear[1] ?? 0, level + 5, wall + 4], Material.air);
  }
}
