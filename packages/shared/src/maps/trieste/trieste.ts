import { Team } from "#/team.ts";
import { GunKind } from "#/vehicles/fixed-gun.ts";
import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { Climate, type GameMap, MapId, type MapSide } from "../game-map.ts";
import { beside, plantAt, raisePoles } from "../kit/along.ts";
import { buildBases, vehiclesOf } from "../kit/bases.ts";
import { lineWithBags, pourBunker } from "../kit/fieldworks.ts";
import { outside } from "../kit/lines.ts";
import { buildStrongholds } from "../kit/outskirts.ts";
import { Front, plotOf } from "../kit/plot.ts";
import { Prop } from "../kit/props.ts";
import { reserve } from "../kit/reserve.ts";
import { SitePlan } from "../kit/site-plan.ts";
import { lightStreets, litterStreets, type Street } from "../kit/streets.ts";
import { growAll, type Placed, placeAll, strewProps } from "../kit/strew.ts";
import { type Grow, growCypress, growOak, growOlive, growSprout, growStonePine, growThicket } from "../kit/trees.ts";
import { BLOCKS, digPits, gunsIn, Heading, type Nest, spawnsAt } from "../layout.ts";
import { rolling } from "../terrain.ts";
import { buildCanal, buildCity, buildHarbour, buildHeadlands, buildHill, buildVillas } from "./city.ts";
import { ground, layLand } from "./land.ts";
import {
  BASES,
  CANAL,
  HILL,
  HOTSPOTS,
  LANES,
  OUTSKIRTS,
  ROADS,
  SHORE,
  STREETS,
  TANK_POSTS,
  TRACKS,
  TRENCHES,
  VINEYARDS,
  ZONES,
} from "./plan.ts";

const { east, north, south, west } = Heading;

const NESTS: readonly Nest[] = [
  { kind: GunKind.flak, team: Team.allies, at: [350, 306], yaw: east, open: [-1, 0] },
  { kind: GunKind.flak, team: Team.allies, at: [350, 246], yaw: east, open: [-1, 0] },
  { kind: GunKind.flak, team: Team.allies, at: [304, 462], yaw: east, open: [-1, 0] },
  { kind: GunKind.flak, team: Team.comintern, at: [718, 360], yaw: west, open: [1, 0] },
  { kind: GunKind.flak, team: Team.comintern, at: [708, 214], yaw: west, open: [1, 0] },
  { kind: GunKind.flak, team: Team.comintern, at: [698, 462], yaw: west, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.allies, at: [500, 336], yaw: east, open: [-1, 0] },
  { kind: GunKind.machineGun, team: Team.comintern, at: [526, 370], yaw: west, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.allies, at: [434, 482], yaw: east, open: [-1, 0] },
  { kind: GunKind.machineGun, team: Team.comintern, at: [596, 458], yaw: west, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.comintern, at: [636, 420], yaw: west, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.allies, at: [560, 490], yaw: east, open: [-1, 0] },
  { kind: GunKind.machineGun, team: Team.comintern, at: [588, 228], yaw: south, open: [0, -1] },
  { kind: GunKind.machineGun, team: Team.allies, at: [520, 226], yaw: north, open: [0, 1] },
  { kind: GunKind.heavy, team: Team.allies, at: [364, 336], yaw: east, open: null },
  { kind: GunKind.heavy, team: Team.allies, at: [386, 462], yaw: east, open: null },
  { kind: GunKind.heavy, team: Team.comintern, at: [702, 308], yaw: west, open: null },
  { kind: GunKind.heavy, team: Team.comintern, at: [676, 246], yaw: west, open: null },
];

const SIDES: readonly [MapSide, MapSide] = [
  { team: Team.allies, spawns: [spawnsAt(350, 346, east), spawnsAt(338, 234, east), spawnsAt(318, 434, east)] },
  { team: Team.comintern, spawns: [spawnsAt(692, 342, west), spawnsAt(716, 230, west), spawnsAt(712, 440, west)] },
];

const PLACED: readonly Placed[] = [
  [Prop.statue, 512, 356],
  [Prop.bench, 506, 352, Front.east],
  [Prop.bench, 518, 352, Front.east],
  [Prop.stall, 498, 366],
  [Prop.stall, 504, 372],
  [Prop.stall, 526, 338],
  [Prop.column, 616, 420],
  [Prop.statue, 616, 454],
  [Prop.bench, 604, 432],
  [Prop.bench, 628, 432],
  [Prop.stall, 600, 418],
  [Prop.stall, 634, 446],
  [Prop.car, 592, 440, Front.east],
  [Prop.car, 640, 456, Front.east],
  [Prop.tram, 470, 322],
  [Prop.tram, 602, 476],
  [Prop.tram, 358, 476],
  [Prop.barricade, 456, 326, Front.east],
  [Prop.barricade, 566, 318, Front.east],
  [Prop.barricade, 470, 471, Front.east],
  [Prop.barricade, 548, 481, Front.east],
  [Prop.wreck, 534, 325],
  [Prop.wreck, 624, 319, Front.south],
  [Prop.wreck, 442, 410, Front.east],
  [Prop.wreck, 582, 288, Front.east],
  [Prop.wreck, 700, 172, Front.east],
  [Prop.wreck, 452, 144],
  [Prop.fallenPlane, 640, 118],
  [Prop.fallenPlane, 300, 226],
  [Prop.fieldGun, 664, 230, Front.south],
  [Prop.fieldGun, 380, 218],
  [Prop.lorry, 406, 318],
  [Prop.lorry, 676, 326, Front.south],
];

const HEATH: readonly Grow[] = [
  growStonePine,
  growThicket,
  growOak,
  growStonePine,
  growThicket,
  growSprout,
  growCypress,
];

const WAYS: readonly Street[] = [
  ...STREETS,
  ...ROADS.map(({ places, width }) => ({ places: places.map(([x, z]) => [x, z] as const), width })),
];

/** What never happened: in 1946 the war went on between those who had won it, over a harbour on the Adriatic. */
export const TRIESTE: GameMap = {
  id: MapId.trieste,
  name: "Trieste",
  climate: Climate.summer,
  sides: SIDES,
  ground,
  build,
  ...vehiclesOf(BASES, [Team.allies, Team.comintern]),
  guns: gunsIn(NESTS),
  hotspots: HOTSPOTS,
  zones: ZONES,
  ...OUTSKIRTS,
  tankPosts: TANK_POSTS,
  night: null,
};

function build(world: VoxelWorld): void {
  const plan = new SitePlan();
  layLand(world);
  reserve(plan, {
    ways: [
      ...WAYS,
      ...LANES.map((places) => ({ places, width: 5 })),
      ...TRACKS.map((places) => ({ places, width: 5 })),
      { places: CANAL, width: 14 },
    ],
    bases: BASES,
    sides: SIDES,
    hotspots: HOTSPOTS,
    tankPosts: TANK_POSTS,
    nests: NESTS,
    outskirts: OUTSKIRTS,
  });
  plan.take([-40, SHORE, 1104, 200]);
  buildCity(world, plan);
  buildHill(world, plan);
  buildCanal(world, plan);
  buildHarbour(world, plan);
  buildHeadlands(world, plan);
  buildVillas(world, plan);
  buildBases(world, plan, BASES);
  buildStrongholds(world, plan, OUTSKIRTS.strongholds);
  placeAll(world, plan, PLACED);
  fortify(world, plan);
  litterStreets(world, STREETS, {
    kinds: [Prop.car, Prop.crates, Prop.rubble, Prop.cart, Prop.bench, Prop.car, Prop.barricade],
    every: 14,
    clear: [...TANK_POSTS, ...HOTSPOTS, ...NESTS.map(({ at }) => at)],
  });
  plantVines(world, plan);
  strewProps(world, plan, { within: [180, 60, 660, 200], spacing: 24, seed: 141, share: () => 60 }, [
    Prop.boulder,
    Prop.boulder,
    Prop.crates,
    Prop.wreck,
    Prop.shells,
    Prop.fieldGun,
    Prop.wire,
  ]);
  strewProps(world, plan, { within: [296, 400, 500, 84], spacing: 13, seed: 142, share: () => 70 }, [
    Prop.crates,
    Prop.drums,
    Prop.reel,
    Prop.lorry,
    Prop.coal,
    Prop.girders,
  ]);
  plant(world, plan);
  lightStreets(world, STREETS, 24);
  digPits(world, NESTS);
}

function fortify(world: VoxelWorld, plan: SitePlan): void {
  for (const places of TRENCHES) {
    lineWithBags(world, [...beside(places, 0.5, 1.6)]);
    plan.takeWay(places, 5);
  }
  for (const [lot, front] of [
    [[428, 210, 7, 8], Front.east],
    [[668, 176, 7, 8], Front.west],
    [[476, 246, 8, 7], Front.north],
    [[700, 270, 7, 8], Front.west],
  ] as const) {
    if (plan.isClear(lot)) {
      plan.take(lot, 2);
      pourBunker(plotOf(world, lot, front), Material.stone);
    }
  }
}

/** Rows of vines as high as a man, with room to walk between them. */
function plantVines(world: VoxelWorld, plan: SitePlan): void {
  for (const [x, z, wide, deep] of VINEYARDS) {
    for (let row = z + 1.5; row < z + deep; row += 3) {
      plantRow(world, plan, [x, row, wide]);
    }
  }
}

function plantRow(world: VoxelWorld, plan: SitePlan, [x, z, wide]: readonly [number, number, number]): void {
  const blockZ = Math.floor(z * BLOCKS);
  for (let along = x; along < x + wide; along += 1) {
    // Every row has gaps, so that nobody has to walk around it.
    if (plan.isFree(along, z, 1) && Math.floor(along + z) % 13 > 1) {
      const blockX = along * BLOCKS;
      const level = world.groundAt(blockX, blockZ);
      world.fill(
        { from: [blockX, level, blockZ], to: [blockX + BLOCKS, level + 3, blockZ + 1] },
        along % 5 === 0 ? Material.wood : Material.foliage,
      );
    }
  }
}

function plant(world: VoxelWorld, plan: SitePlan): void {
  for (const [from, to] of [
    [
      [210, 322],
      [326, 322],
    ],
    [
      [700, 322],
      [816, 322],
    ],
  ] as const) {
    plantAt(world, beside([from, to], 10, 7, -7), growCypress, plan);
  }
  growAll(world, plan, { within: [HILL[0] - 90, HILL[1] - 60, 190, 126], spacing: 8, seed: 151, share: () => 58 }, [
    growStonePine,
    growStonePine,
    growCypress,
    growOlive,
    growThicket,
  ]);
  const thick = (x: number, z: number): number => {
    const isVineyard = VINEYARDS.some((rect) => outside(rect, x, z) < 1);
    const share = rolling(x * 2 + 700, z * 2, 60) > 0.48 ? 72 : 14;
    return isVineyard ? 0 : share;
  };
  growAll(world, plan, { within: [4, 4, 1016, 258], spacing: 9, seed: 152, share: thick }, HEATH);
  growAll(world, plan, { within: [110, 250, 270, 236], spacing: 10, seed: 153, share: thick }, HEATH);
  growAll(world, plan, { within: [690, 250, 230, 236], spacing: 10, seed: 154, share: thick }, HEATH);
  raisePoles(world, beside(TRACKS[0] ?? [], 26, -4), plan);
}
