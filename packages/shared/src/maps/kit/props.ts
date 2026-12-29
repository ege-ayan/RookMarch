import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { scatter } from "../terrain.ts";
import { Front, Plot } from "./plot.ts";
import {
  buildBarricade,
  buildBench,
  buildBoat,
  buildBus,
  buildCar,
  buildColumn,
  buildFallenPlane,
  buildFieldGun,
  buildHaystack,
  buildStatue,
  dropBeams,
  raiseCross,
  raiseGraves,
  setHedgehog,
  setTeeth,
  stackBales,
  stackShells,
  standReel,
  stretchWire,
} from "./war-props.ts";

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
  wagon: 13,
  flatWagon: 14,
  tram: 15,
  lathe: 16,
  tankHull: 17,
  girders: 18,
  coal: 19,
  logs: 20,
  brazier: 21,
  snowman: 22,
  sledge: 23,
  locomotive: 24,
  boulder: 25,
  hedgehog: 26,
  teeth: 27,
  wire: 28,
  barricade: 29,
  car: 30,
  bus: 31,
  column: 32,
  bench: 33,
  fieldGun: 34,
  fallenPlane: 35,
  haystack: 36,
  boat: 37,
  reel: 38,
  shells: 39,
  beams: 40,
  graves: 41,
  cross: 42,
  statue: 43,
  bales: 44,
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
  [Prop.wagon]: { size: [14, 6], build: buildWagon },
  [Prop.flatWagon]: {
    size: [14, 6],
    build: (plot) => {
      layBogies(plot);
      plot.fill([5, 2, 1], [9, 4, 5], Material.wood);
    },
  },
  [Prop.tram]: { size: [18, 5], build: buildTram },
  [Prop.lathe]: { size: [7, 3], build: buildLathe },
  [Prop.tankHull]: { size: [12, 6], build: buildTankHull },
  [Prop.girders]: {
    size: [12, 3],
    build: (plot) => {
      plot.fill([0, 0, 0], [12, 1, 3], Material.rust);
      plot.fill([1, 1, 0], [11, 2, 2], Material.metal);
    },
  },
  [Prop.coal]: { size: [10, 10], build: heapCoal },
  [Prop.logs]: { size: [14, 5], build: stackLogs },
  [Prop.brazier]: {
    size: [2, 2],
    build: (plot) => {
      plot.fill([0, 0, 0], [2, 1, 2], Material.rust);
      plot.fill([0, 1, 0], [2, 2, 2], Material.lamp);
    },
  },
  [Prop.snowman]: { size: [3, 3], build: buildSnowman },
  [Prop.sledge]: { size: [8, 4], build: buildSledge },
  [Prop.locomotive]: { size: [34, 6], build: buildLocomotive },
  [Prop.boulder]: { size: [6, 5], build: buildBoulder },
  [Prop.hedgehog]: { size: [3, 3], build: setHedgehog },
  [Prop.teeth]: { size: [14, 4], build: setTeeth },
  [Prop.wire]: { size: [12, 2], build: stretchWire },
  [Prop.barricade]: { size: [12, 4], build: buildBarricade },
  [Prop.car]: { size: [8, 4], build: buildCar },
  [Prop.bus]: { size: [18, 5], build: buildBus },
  [Prop.column]: { size: [3, 3], build: buildColumn },
  [Prop.bench]: { size: [5, 2], build: buildBench },
  [Prop.fieldGun]: { size: [12, 6], build: buildFieldGun },
  [Prop.fallenPlane]: { size: [18, 20], build: buildFallenPlane },
  [Prop.haystack]: { size: [8, 8], build: buildHaystack },
  [Prop.boat]: { size: [11, 5], build: buildBoat },
  [Prop.reel]: { size: [5, 4], build: standReel },
  [Prop.shells]: { size: [7, 2], build: stackShells },
  [Prop.beams]: { size: [10, 6], build: dropBeams },
  [Prop.graves]: { size: [18, 12], build: raiseGraves },
  [Prop.cross]: { size: [3, 1], build: raiseCross },
  [Prop.statue]: { size: [6, 6], build: buildStatue },
  [Prop.bales]: { size: [8, 4], build: stackBales },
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
  plot.fill([0, 2, 0], [8, 6, 5], Material.canvas);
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
    plot.fill([layer, up, 0], [layer + 1, up + 1, 10], Material.canvas);
    plot.fill([9 - layer, up, 0], [10 - layer, up + 1, 10], Material.canvas);
  }
  plot.fill([0, 0, 0], [1, 1, 10], Material.canvas);
  plot.fill([9, 0, 0], [10, 1, 10], Material.canvas);
}

/** What a wagon stands on. It stays as cover when the rest has burnt. */
function layBogies(plot: Plot): void {
  for (const along of [1, 10]) {
    plot.fill([along, 0, 1], [along + 3, 1, 5], Material.metal);
  }
  plot.fill([0, 1, 0], [14, 2, 6], Material.metal);
}

/** A goods wagon. The doors of some stand open on both sides. */
function buildWagon(plot: Plot): void {
  const planks = plot.seed % 3 === 0 ? Material.rust : Material.wood;
  layBogies(plot);
  plot.fill([0, 2, 0], [14, 7, 6], planks);
  plot.fill([1, 2, 1], [13, 6, 5], Material.air);
  plot.fill([0, 7, 1], [14, 8, 5], Material.slate);
  if (plot.seed % 2 === 0) {
    plot.fill([5, 2, 0], [9, 6, 6], Material.air);
  }
}

/** Burnt out, with every window gone. */
function buildTram(plot: Plot): void {
  plot.fill([2, 0, 1], [5, 1, 4], Material.metal);
  plot.fill([13, 0, 1], [16, 1, 4], Material.metal);
  plot.fill([0, 1, 0], [18, 3, 5], Material.rust);
  plot.fill([0, 3, 0], [18, 5, 5], Material.air);
  for (const along of [0, 4, 8, 13, 17]) {
    plot.column(along, 0, [3, 5], Material.rust);
    plot.column(along, 4, [3, 5], Material.rust);
  }
  plot.fill([0, 5, 0], [18, 6, 5], Material.metal);
}

function buildLathe(plot: Plot): void {
  plot.fill([0, 0, 0], [7, 2, 2], Material.metal);
  plot.fill([0, 2, 0], [2, 3, 2], Material.rust);
  plot.fill([5, 2, 0], [6, 3, 2], Material.metal);
  plot.fill([2, 0, 2], [4, 1, 3], Material.wood);
}

/** A tank that was never finished, without its turret. */
function buildTankHull(plot: Plot): void {
  plot.fill([0, 0, 0], [12, 2, 1], Material.metal);
  plot.fill([0, 0, 5], [12, 2, 6], Material.metal);
  plot.fill([0, 1, 1], [12, 2, 5], Material.rust);
  plot.fill([1, 2, 0], [11, 3, 6], Material.rust);
  plot.fill([3, 3, 1], [8, 4, 5], plot.seed % 2 === 0 ? Material.metal : Material.air);
}

function heapCoal(plot: Plot): void {
  for (let layer = 0; layer < 4; layer += 1) {
    plot.fill([layer, layer, layer], [10 - layer, layer + 1, 10 - layer], Material.slate);
  }
}

/** Felled trunks, stacked to a man's height. */
function stackLogs(plot: Plot): void {
  plot.fill([0, 0, 0], [14, 2, 5], Material.wood);
  plot.fill([1, 2, 1], [13, 4, 4], Material.wood);
  for (const along of [0, 13]) {
    plot.fill([along, 0, 0], [along + 1, 1, 5], Material.hay);
  }
}

/** Somebody has given it a helmet. */
function buildSnowman(plot: Plot): void {
  plot.fill([0, 0, 0], [3, 2, 3], Material.snow);
  plot.fill([1, 2, 1], [2, 3, 2], Material.snow);
  plot.column(1, 1, [3, 4], Material.metal);
}

function buildSledge(plot: Plot): void {
  plot.fill([0, 0, 0], [8, 1, 1], Material.metal);
  plot.fill([0, 0, 3], [8, 1, 4], Material.metal);
  plot.fill([0, 1, 0], [7, 2, 4], Material.wood);
  plot.fill([1, 2, 0], [4, 3, 3], Material.canvas);
}

/** An express engine and its tender, with their front to the left. */
function buildLocomotive(plot: Plot): void {
  for (const along of [2, 6, 10, 14, 22, 26, 30]) {
    plot.fill([along, 0, 0], [along + 3, 3, 1], Material.rust);
    plot.fill([along, 0, 5], [along + 3, 3, 6], Material.rust);
  }
  plot.fill([0, 1, 1], [34, 3, 5], Material.metal);
  plot.fill([0, 1, 0], [1, 3, 6], Material.rust);
  plot.fill([1, 3, 1], [14, 7, 5], Material.slate);
  plot.fill([1, 4, 0], [13, 6, 6], Material.slate);
  plot.fill([0, 4, 2], [1, 6, 4], Material.lamp);
  plot.fill([2, 7, 2], [4, 10, 4], Material.metal);
  plot.fill([7, 7, 2], [9, 8, 4], Material.metal);
  // The cab, open at its sides.
  plot.fill([14, 3, 0], [20, 9, 6], Material.metal);
  plot.fill([15, 3, 1], [20, 8, 5], Material.air);
  plot.fill([16, 5, 0], [19, 7, 6], Material.air);
  plot.fill([13, 9, -1], [21, 10, 7], Material.slate);
  plot.fill([21, 3, 0], [34, 7, 6], Material.metal);
  plot.fill([22, 5, 1], [33, 8, 5], Material.slate);
}

/** As high as a man, and narrower at its top. */
function buildBoulder(plot: Plot): void {
  plot.fill([0, -1, 0], [6, 2, 5], Material.stone);
  plot.fill([1, 0, 1], [6, 4, 5], Material.stone);
  plot.fill([2, 4, 1], [5, 5, 4], Material.stone);
}

/** How far from its middle a prop reaches at most, in metres. */
export function reachOf(prop: Prop): number {
  const [width, depth] = PROPS[prop].size;
  return Math.max(width, depth) * 0.25;
}
