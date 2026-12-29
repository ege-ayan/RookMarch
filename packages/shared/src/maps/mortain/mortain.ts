import { Team } from "#/team.ts";
import { GunKind } from "#/vehicles/fixed-gun.ts";
import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { Climate, type GameMap, MapId, type MapSide } from "../game-map.ts";
import { beside, plantAt, raisePoles } from "../kit/along.ts";
import { buildBases, vehiclesOf } from "../kit/bases.ts";
import { growBanks } from "../kit/bocage.ts";
import { lineWithBags, pourBunker, roofTrench } from "../kit/fieldworks.ts";
import { buildStrongholds } from "../kit/outskirts.ts";
import { Front, plotOf } from "../kit/plot.ts";
import { Prop } from "../kit/props.ts";
import { reserve } from "../kit/reserve.ts";
import { SitePlan } from "../kit/site-plan.ts";
import { lightStreets, litterStreets, type Street } from "../kit/streets.ts";
import { growAll, type Placed, placeAll, strewProps } from "../kit/strew.ts";
import {
  fellTrunk,
  type Grow,
  growBeech,
  growBirch,
  growFruit,
  growOak,
  growPoplar,
  growSprout,
  growSpruce,
  growThicket,
} from "../kit/trees.ts";
import { digPits, gunsIn, Heading, type Nest, spawnsAt } from "../layout.ts";
import { rolling } from "../terrain.ts";
import { ground, layLand } from "./land.ts";
import {
  BASES,
  FIELDS,
  HILL,
  HOTSPOTS,
  OUTSKIRTS,
  RIVER,
  ROADS,
  STREETS,
  TANK_POSTS,
  TRACKS,
  TRENCHES,
  ZONES,
} from "./plan.ts";
import { buildAbbey, buildBridges, buildChapel, buildFarms, buildStation, buildTown } from "./town.ts";

const { east, north, south, west } = Heading;

const NESTS: readonly Nest[] = [
  { kind: GunKind.flak, team: Team.allies, at: [342, 326], yaw: east, open: [-1, 0] },
  { kind: GunKind.flak, team: Team.allies, at: [342, 244], yaw: east, open: [-1, 0] },
  { kind: GunKind.flak, team: Team.allies, at: [356, 418], yaw: east, open: [-1, 0] },
  { kind: GunKind.flak, team: Team.axis, at: [684, 322], yaw: west, open: [1, 0] },
  { kind: GunKind.flak, team: Team.axis, at: [704, 412], yaw: west, open: [1, 0] },
  { kind: GunKind.flak, team: Team.axis, at: [652, 222], yaw: west, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.allies, at: [446, 318], yaw: east, open: [-1, 0] },
  { kind: GunKind.machineGun, team: Team.axis, at: [572, 316], yaw: west, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.allies, at: [412, 452], yaw: east, open: [-1, 0] },
  { kind: GunKind.machineGun, team: Team.axis, at: [612, 222], yaw: west, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.axis, at: [622, 226], yaw: south, open: [0, -1] },
  { kind: GunKind.machineGun, team: Team.allies, at: [496, 148], yaw: east, open: [-1, 0] },
  { kind: GunKind.machineGun, team: Team.axis, at: [580, 430], yaw: west, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.allies, at: [524, 220], yaw: north, open: [0, 1] },
  { kind: GunKind.heavy, team: Team.allies, at: [410, 316], yaw: east, open: null },
  { kind: GunKind.heavy, team: Team.allies, at: [410, 454], yaw: east, open: null },
  { kind: GunKind.heavy, team: Team.axis, at: [614, 344], yaw: west, open: null },
  { kind: GunKind.heavy, team: Team.axis, at: [634, 448], yaw: west, open: null },
];

const SIDES: readonly [MapSide, MapSide] = [
  { team: Team.allies, spawns: [spawnsAt(354, 348, east), spawnsAt(336, 214, east), spawnsAt(346, 426, east)] },
  { team: Team.axis, spawns: [spawnsAt(677, 322, west), spawnsAt(700, 262, west), spawnsAt(694, 428, west)] },
];

const PLACED: readonly Placed[] = [
  [Prop.wreck, 476, 336],
  [Prop.wreck, 512, 412, Front.east],
  [Prop.wreck, 640, 334],
  [Prop.wreck, 620, 326],
  [Prop.wreck, 448, 444],
  [Prop.wreck, 546, 444],
  [Prop.lorry, 380, 336],
  [Prop.lorry, 660, 340],
  [Prop.lorry, 508, 232, Front.east],
  [Prop.fallenPlane, 496, 470],
  [Prop.fallenPlane, 646, 416],
  [Prop.fallenPlane, 322, 292],
  [Prop.fieldGun, 610, 232],
  [Prop.crates, 516, 224],
];

const FOREST: readonly Grow[] = [
  growBeech,
  growBeech,
  growOak,
  growBirch,
  growSpruce,
  growThicket,
  growThicket,
  growSprout,
];
const SPRUCES: readonly Grow[] = [growSpruce, growSpruce, growSpruce, growBirch, growThicket, fellTrunk];

const WAYS: readonly Street[] = [...STREETS, ...ROADS].map(({ places, width }) => ({
  places: places.map(([x, z]) => [x, z] as const),
  width,
}));

/** Normandy in August 1944: a town of granite, small fields behind high hedges, and a hill that sees all of it. */
export const MORTAIN: GameMap = {
  id: MapId.mortain,
  name: "Mortain",
  climate: Climate.summer,
  sides: SIDES,
  ground,
  build,
  ...vehiclesOf(BASES, [Team.allies, Team.axis]),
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
      ...TRACKS.map((places) => ({ places, width: 6 })),
      { places: RIVER.upper, width: 9 },
      { places: RIVER.lower, width: 11 },
    ],
    bases: BASES,
    sides: SIDES,
    hotspots: HOTSPOTS,
    tankPosts: TANK_POSTS,
    nests: NESTS,
    outskirts: OUTSKIRTS,
  });
  buildTown(world, plan);
  buildAbbey(world, plan);
  buildStation(world, plan);
  buildChapel(world, plan);
  buildFarms(world, plan);
  buildBridges(world, plan);
  buildBases(world, plan, BASES);
  buildStrongholds(world, plan, OUTSKIRTS.strongholds);
  placeAll(world, plan, PLACED);
  fortify(world, plan);
  growBanks(world, plan, FIELDS);
  const clear = [...TANK_POSTS, ...HOTSPOTS, ...NESTS.map(({ at }) => at)];
  litterStreets(world, WAYS.slice(0, STREETS.length), {
    kinds: [Prop.rubble, Prop.cart, Prop.car, Prop.beams, Prop.crates, Prop.barricade],
    every: 13,
    clear,
  });
  strewProps(world, plan, { within: [280, 236, 440, 320], spacing: 21, seed: 51, share: () => 55 }, [
    Prop.haystack,
    Prop.hayBale,
    Prop.crates,
    Prop.wreck,
    Prop.shells,
    Prop.boulder,
    Prop.fieldGun,
    Prop.cross,
  ]);
  plant(world, plan);
  lightStreets(world, WAYS.slice(0, STREETS.length), 24);
  digPits(world, NESTS);
}

function fortify(world: VoxelWorld, plan: SitePlan): void {
  for (const places of TRENCHES) {
    lineWithBags(world, [...beside(places, 0.5, 1.6)]);
    plan.takeWay(places, 5);
  }
  roofTrench(world, plan, [622, 242], Material.grass);
  roofTrench(world, plan, [600, 198], Material.grass);
  for (const [lot, front] of [
    [[596, 252, 8, 7], Front.south],
    [[676, 372, 7, 8], Front.west],
    [[334, 310, 7, 8], Front.east],
    [[430, 226, 7, 8], Front.east],
  ] as const) {
    plan.take(lot, 2);
    pourBunker(plotOf(world, lot, front), Material.grass);
  }
}

function plant(world: VoxelWorld, plan: SitePlan): void {
  // Orchards behind the farms.
  for (const [index, within] of (
    [
      [464, 422, 42, 14],
      [518, 418, 56, 18],
      [576, 340, 48, 60],
      [630, 480, 36, 14],
      [288, 354, 34, 38],
    ] as const
  ).entries()) {
    growAll(world, plan, { within, spacing: 8, seed: 61 + index, share: () => 88 }, [growFruit]);
  }
  plantAt(
    world,
    beside(
      [
        [340, 336],
        [404, 330],
      ],
      14,
      6.5,
      -6.5,
    ),
    growPoplar,
    plan,
  );
  plantAt(
    world,
    beside(
      [
        [604, 330],
        [820, 334],
      ],
      14,
      6.5,
      -6.5,
    ),
    growPoplar,
    plan,
  );
  plantAt(world, beside(RIVER.lower, 12, 8, -8), growPoplar, plan);
  growAll(
    world,
    plan,
    { within: [HILL[0] - 90, HILL[1] - 96, 180, 176], spacing: 8, seed: 71, share: onTheHill },
    FOREST,
  );
  growAll(world, plan, { within: [404, 60, 170, 150], spacing: 8, seed: 72, share: () => 66 }, FOREST);
  growAll(world, plan, { within: [270, 60, 134, 190], spacing: 8, seed: 73, share: () => 66 }, SPRUCES);
  const thick = (x: number, z: number): number => (rolling(x * 2 + 900, z * 2, 80) > 0.36 ? 72 : 8);
  for (const [index, within] of (
    [
      [4, 4, 266, 632],
      [738, 4, 282, 632],
      [270, 4, 468, 56],
      [270, 556, 468, 80],
    ] as const
  ).entries()) {
    growAll(world, plan, { within, spacing: 9.5, seed: 74 + index, share: thick }, index % 2 === 0 ? FOREST : SPRUCES);
  }
  raisePoles(
    world,
    beside(
      [
        [398, 10],
        [398, 630],
      ],
      26,
      0,
    ),
    plan,
  );
}

/** Open at the top, where the defenders have cut down what stood in their view. */
function onTheHill(x: number, z: number): number {
  const away = Math.hypot(x - HILL[0], z - HILL[1]);
  return away < 34 ? 14 : 70;
}
