import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { scatter } from "../terrain.ts";
import { Front, Plot } from "./plot.ts";

/** Small things that stand about. All give cover: two blocks to crouch behind, four or more to stand behind. */
export const Prop = {
  hayBale: 0,
  crates: 1,
  cart: 2,
  lorry: 3,
  stall: 4,
  sandbags: 5,
  wreck: 6,
  woodpile: 7,
  well: 8,
  trough: 9,
  drums: 10,
  rubble: 11,
  tent: 12,
} as const;
export type Prop = (typeof Prop)[keyof typeof Prop];

type Size = readonly [width: number, depth: number];

/** How much ground each takes, in blocks, and how it is built there. */
const PROPS: Readonly<Record<Prop, { size: Size; build: (plot: Plot) => void }>> = {
  [Prop.hayBale]: {
    size: [4, 3],
    build: (plot) => {
      plot.fill([0, 0, 0], [4, 2 + (plot.seed % 2) * 2, 3], Material.hay);
    },
  },
  [Prop.crates]: { size: [5, 4], build: stackCrates },
  [Prop.cart]: { size: [8, 4], build: buildCart },
  [Prop.lorry]: { size: [13, 5], build: buildLorry },
  [Prop.stall]: { size: [7, 5], build: buildStall },
  [Prop.sandbags]: { size: [8, 4], build: layBags },
  [Prop.wreck]: { size: [12, 6], build: buildWreck },
  [Prop.woodpile]: {
    size: [8, 2],
    build: (plot) => {
      plot.fill([0, 0, 0], [8, 4, 2], Material.wood);
    },
  },
  [Prop.well]: { size: [4, 4], build: buildWell },
  [Prop.trough]: { size: [6, 2], build: buildTrough },
  [Prop.drums]: { size: [5, 3], build: standDrums },
  [Prop.rubble]: {
    size: [8, 8],
    build: (plot) => {
      heapRubble(plot, [4, 4], 4);
    },
  },
  [Prop.tent]: { size: [10, 10], build: pitchTent },
};

/** `x` and `z` are its middle, in blocks. */
export type PropPlan = { prop: Prop; x: number; z: number; front?: Front };

export function placeProp(world: VoxelWorld, { prop, x, z, front = Front.north }: PropPlan): void {
  const { size, build } = PROPS[prop];
  const [width, depth] = size;
  const [spanX, spanZ] = front === Front.north || front === Front.south ? [width, depth] : [depth, width];
  const corner = { x: Math.round(x - spanX / 2), z: Math.round(z - spanZ / 2) };
  build(new Plot(world, { ...corner, width, depth, front }));
}

/** A low mound that can be walked over. */
export function heapRubble(plot: Plot, [along, back]: readonly [number, number], reach: number): void {
  for (let a = -reach; a <= reach; a += 1) {
    for (let b = -reach; b <= reach; b += 1) {
      const height = Math.min(
        3,
        Math.ceil((reach - Math.hypot(a, b)) * 0.7 + (scatter(along + a, back + b) % 3) * 0.3),
      );
      if (height > 0) {
        plot.column(along + a, back + b, [0, height], Material.rubble);
      }
    }
  }
}

function stackCrates(plot: Plot): void {
  plot.fill([0, 0, 0], [2, 2, 2], Material.wood);
  plot.fill([3, 0, 0], [5, 2, 2], Material.wood);
  plot.fill([1, 0, 2], [3, 2, 4], Material.wood);
  plot.fill([3, 0, 2], [5, 4, 4], Material.wood);
}

function buildCart(plot: Plot): void {
  plot.fill([0, 1, 0], [6, 2, 4], Material.wood);
  plot.fill([0, 2, 0], [6, 3, 1], Material.wood);
  plot.fill([0, 2, 3], [6, 3, 4], Material.wood);
  plot.fill([2, 0, 0], [4, 2, 1], Material.metal);
  plot.fill([2, 0, 3], [4, 2, 4], Material.metal);
  plot.fill([6, 0, 1], [8, 1, 3], Material.wood);
  plot.fill([1, 2, 1], [5, 3 + (plot.seed % 2), 3], Material.hay);
}

function buildLorry(plot: Plot): void {
  for (const along of [1, 9]) {
    plot.fill([along, 0, 0], [along + 2, 2, 5], Material.metal);
  }
  plot.fill([0, 1, 0], [13, 2, 5], Material.rust);
  plot.fill([0, 2, 0], [8, 6, 5], Material.cloth);
  plot.fill([0, 2, 1], [1, 5, 4], Material.air);
  plot.fill([9, 2, 0], [12, 5, 5], Material.rust);
  plot.fill([10, 3, 0], [12, 4, 5], Material.air);
}

function buildStall(plot: Plot): void {
  for (const along of [0, 6]) {
    plot.column(along, 0, [0, 5], Material.wood);
    plot.column(along, 4, [0, 5], Material.wood);
  }
  plot.fill([0, 0, 1], [7, 2, 3], Material.wood);
  plot.fill([0, 5, 0], [7, 6, 5], Material.cloth);
}

function layBags(plot: Plot): void {
  plot.fill([0, 0, 0], [8, 2, 1], Material.sandbag);
  plot.fill([0, 0, 1], [1, 2, 4], Material.sandbag);
  plot.fill([7, 0, 1], [8, 2, 4], Material.sandbag);
}

/** A tank that burnt out long ago. */
function buildWreck(plot: Plot): void {
  plot.fill([0, 0, 0], [12, 2, 1], Material.metal);
  plot.fill([0, 0, 5], [12, 2, 6], Material.metal);
  plot.fill([1, 1, 1], [11, 3, 5], Material.rust);
  plot.fill([3, 3, 1], [8, 5, 5], Material.rust);
  plot.fill([8, 3, 2], [13, 4, 3], Material.metal);
}

function buildWell(plot: Plot): void {
  plot.fill([0, 0, 0], [4, 2, 4], Material.stone);
  plot.fill([1, 1, 1], [3, 2, 3], Material.air);
  plot.column(0, 1, [2, 6], Material.wood);
  plot.column(3, 1, [2, 6], Material.wood);
  plot.fill([-1, 6, 0], [5, 7, 4], Material.slate);
}

function buildTrough(plot: Plot): void {
  plot.fill([0, 0, 0], [6, 2, 2], Material.stone);
}

function standDrums(plot: Plot): void {
  plot.fill([0, 0, 0], [2, 2, 2], Material.rust);
  plot.fill([2, 0, 1], [4, 2, 3], Material.metal);
  plot.fill([4, 0, 0], [5, 2, 1], Material.rust);
}

/** Open at both ends. */
function pitchTent(plot: Plot): void {
  for (let layer = 0; layer < 5; layer += 1) {
    const up = layer + 1;
    plot.fill([layer, up, 0], [layer + 1, up + 1, 10], Material.cloth);
    plot.fill([9 - layer, up, 0], [10 - layer, up + 1, 10], Material.cloth);
  }
  plot.fill([0, 0, 0], [1, 1, 10], Material.cloth);
  plot.fill([9, 0, 0], [10, 1, 10], Material.cloth);
}
