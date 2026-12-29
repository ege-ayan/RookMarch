import { Team } from "#/team.ts";
import { GunKind } from "#/vehicles/fixed-gun.ts";
import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { Climate, type GameMap, MapId, type MapSide } from "../game-map.ts";
import { beside, plantAt, raisePoles } from "../kit/along.ts";
import { buildBases, vehiclesOf } from "../kit/bases.ts";
import { lineWithBags, pourBunker, roofTrench } from "../kit/fieldworks.ts";
import { outside } from "../kit/lines.ts";
import { buildStrongholds } from "../kit/outskirts.ts";
import { Front, plotOf } from "../kit/plot.ts";
import { Prop } from "../kit/props.ts";
import { reserve } from "../kit/reserve.ts";
import { SitePlan } from "../kit/site-plan.ts";
import { growAll, type Placed, placeAll, strewProps } from "../kit/strew.ts";
import { type Grow, growBirch, growDeadTree, growOak, growPoplar, growSprout, growThicket } from "../kit/trees.ts";
import { digPits, gunsIn, Heading, type Nest, spawnsAt } from "../layout.ts";
import { rolling } from "../terrain.ts";
import { ground, layLand, sowFields } from "./land.ts";
import {
  BASES,
  DITCHES,
  FIELDS,
  GULLIES,
  HOTSPOTS,
  LANES,
  OUTSKIRTS,
  RAILWAY,
  RIVER,
  ROADS,
  TANK_POSTS,
  TRENCHES,
  ZONES,
} from "./plan.ts";
import { buildCrossings, buildFarm, buildRailway, buildVillages } from "./villages.ts";

const { east, north, south, west } = Heading;

const NESTS: readonly Nest[] = [
  { kind: GunKind.flak, team: Team.axis, at: [348, 312], yaw: east, open: [-1, 0] },
  { kind: GunKind.flak, team: Team.axis, at: [364, 234], yaw: east, open: [-1, 0] },
  { kind: GunKind.flak, team: Team.axis, at: [348, 446], yaw: east, open: [-1, 0] },
  { kind: GunKind.flak, team: Team.comintern, at: [676, 306], yaw: west, open: [1, 0] },
  { kind: GunKind.flak, team: Team.comintern, at: [666, 228], yaw: west, open: [1, 0] },
  { kind: GunKind.flak, team: Team.comintern, at: [680, 436], yaw: west, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.axis, at: [462, 326], yaw: east, open: [-1, 0] },
  { kind: GunKind.machineGun, team: Team.comintern, at: [562, 314], yaw: west, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.axis, at: [436, 268], yaw: east, open: [-1, 0] },
  { kind: GunKind.machineGun, team: Team.comintern, at: [590, 358], yaw: west, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.axis, at: [500, 200], yaw: north, open: [0, 1] },
  { kind: GunKind.machineGun, team: Team.comintern, at: [532, 218], yaw: south, open: [0, -1] },
  { kind: GunKind.machineGun, team: Team.axis, at: [470, 442], yaw: east, open: [-1, 0] },
  { kind: GunKind.machineGun, team: Team.comintern, at: [552, 438], yaw: west, open: [1, 0] },
  { kind: GunKind.heavy, team: Team.axis, at: [430, 306], yaw: east, open: null },
  { kind: GunKind.heavy, team: Team.axis, at: [430, 434], yaw: east, open: null },
  { kind: GunKind.heavy, team: Team.comintern, at: [596, 306], yaw: west, open: null },
  { kind: GunKind.heavy, team: Team.comintern, at: [598, 434], yaw: west, open: null },
];

const SIDES: readonly [MapSide, MapSide] = [
  { team: Team.axis, spawns: [spawnsAt(350, 334, east), spawnsAt(337, 246, east), spawnsAt(346, 432, east)] },
  { team: Team.comintern, spawns: [spawnsAt(676, 330, west), spawnsAt(688, 236, west), spawnsAt(684, 424, west)] },
];

/** Hundreds of tanks met here on one morning. These are left. */
const PLACED: readonly Placed[] = [
  [Prop.wreck, 392, 316],
  [Prop.wreck, 436, 326, Front.south],
  [Prop.wreck, 460, 310],
  [Prop.wreck, 470, 352, Front.east],
  [Prop.wreck, 562, 326, Front.south],
  [Prop.wreck, 566, 352, Front.east],
  [Prop.wreck, 590, 318],
  [Prop.wreck, 634, 318, Front.south],
  [Prop.wreck, 660, 324],
  [Prop.wreck, 436, 386],
  [Prop.wreck, 540, 376, Front.east],
  [Prop.wreck, 486, 230],
  [Prop.wreck, 556, 230, Front.south],
  [Prop.wreck, 610, 270, Front.east],
  [Prop.wreck, 380, 268, Front.east],
  [Prop.wreck, 640, 440],
  [Prop.wreck, 380, 444, Front.south],
  [Prop.fallenPlane, 420, 246],
  [Prop.fallenPlane, 530, 392],
  [Prop.fallenPlane, 604, 412],
  [Prop.fallenPlane, 656, 280],
  [Prop.fieldGun, 604, 296, Front.south],
  [Prop.fieldGun, 604, 340, Front.south],
  [Prop.fieldGun, 426, 344],
  [Prop.lorry, 340, 270, Front.east],
  [Prop.lorry, 690, 290, Front.east],
];

const FIELD = [
  Prop.wreck,
  Prop.cross,
  Prop.hedgehog,
  Prop.shells,
  Prop.wire,
  Prop.haystack,
  Prop.hayBale,
  Prop.fieldGun,
];
const WOOD: readonly Grow[] = [growBirch, growBirch, growOak, growThicket, growBirch, growThicket, growSprout];

/** The great tank battle south of Kursk, on the twelfth of July 1943, in corn that was ready to be cut. */
export const PROKHOROVKA: GameMap = {
  id: MapId.prokhorovka,
  name: "Prokhorovka",
  climate: Climate.summer,
  sides: SIDES,
  ground,
  build,
  ...vehiclesOf(BASES, [Team.axis, Team.comintern]),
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
      ...ROADS,
      { places: RAILWAY, width: 26 },
      { places: RIVER, width: 13 },
      ...DITCHES.map((places) => ({ places, width: 9 })),
      ...LANES.map((places) => ({ places, width: 5 })),
      ...GULLIES.map((places) => ({ places, width: 7 })),
    ],
    bases: BASES,
    sides: SIDES,
    hotspots: HOTSPOTS,
    tankPosts: TANK_POSTS,
    nests: NESTS,
    outskirts: OUTSKIRTS,
  });
  buildFarm(world, plan);
  buildRailway(world, plan);
  buildVillages(world, plan);
  buildCrossings(world, plan);
  buildBases(world, plan, BASES);
  buildStrongholds(world, plan, OUTSKIRTS.strongholds);
  placeAll(world, plan, PLACED);
  shuntTrain(world, plan);
  fortify(world, plan);
  strewProps(world, plan, { within: [330, 186, 366, 300], spacing: 17, seed: 81, share: () => 62 }, FIELD);
  strewProps(world, plan, { within: [190, 60, 640, 500], spacing: 32, seed: 82, share: () => 55 }, FIELD);
  plant(world, plan);
  sowFields(world, plan);
  digPits(world, NESTS);
}

/** An armoured train that got as far as the station. */
function shuntTrain(world: VoxelWorld, plan: SitePlan): void {
  placeAll(world, plan, [
    [Prop.locomotive, 470, 158.6],
    [Prop.wagon, 454, 158.8],
    [Prop.flatWagon, 446, 158.9],
    [Prop.wagon, 438, 159.1],
    [Prop.wagon, 556, 164],
    [Prop.wagon, 564, 164.2],
    [Prop.flatWagon, 572, 164.2],
    [Prop.wagon, 660, 160],
    [Prop.wagon, 340, 168],
  ]);
}

function fortify(world: VoxelWorld, plan: SitePlan): void {
  for (const places of TRENCHES) {
    lineWithBags(world, [...beside(places, 0.5, 1.6)]);
    plan.takeWay(places, 5);
  }
  for (const place of [
    [429, 256],
    [601, 386],
    [486, 211],
    [343, 300],
  ] as const) {
    roofTrench(world, plan, place, Material.grass);
  }
  for (const [lot, front] of [
    [[560, 280, 7, 8], Front.west],
    [[456, 346, 7, 8], Front.east],
    [[640, 220, 7, 8], Front.west],
    [[372, 218, 8, 7], Front.east],
  ] as const) {
    if (plan.isClear(lot)) {
      plan.take(lot, 2);
      pourBunker(plotOf(world, lot, front), Material.grass);
    }
  }
}

function plant(world: VoxelWorld, plan: SitePlan): void {
  plantAt(world, beside(RIVER, 9, 8.5, -8.5), growOak, plan);
  plantAt(world, beside(RIVER, 6, 11, -11), growThicket, plan);
  // A belt of trees along the road keeps the snow off it in winter.
  plantAt(
    world,
    beside(
      [
        [210, 322],
        [330, 326],
      ],
      11,
      8,
      -8,
    ),
    growPoplar,
    plan,
  );
  plantAt(
    world,
    beside(
      [
        [694, 318],
        [820, 322],
      ],
      11,
      8,
      -8,
    ),
    growPoplar,
    plan,
  );
  plantAt(
    world,
    beside(
      [
        [352, 220],
        [500, 212],
      ],
      10,
      0,
    ),
    growBirch,
    plan,
  );
  for (const places of GULLIES) {
    plantAt(world, beside(places, 7, 6, -6), growBirch, plan);
    plantAt(world, beside(places, 5, 9, -9), growThicket, plan);
  }
  const grove = (x: number, z: number): number => {
    const isSown = FIELDS.some(({ rect }) => outside(rect, x, z) < 1);
    const share = rolling(x * 2 + 300, z * 2, 64) > 0.55 ? 82 : 6;
    return isSown ? 1 : share;
  };
  growAll(world, plan, { within: [4, 4, 1016, 632], spacing: 9, seed: 91, share: grove }, WOOD);
  growAll(world, plan, { within: [330, 186, 366, 290], spacing: 15, seed: 92, share: () => 30 }, [
    growThicket,
    growDeadTree,
    growSprout,
    growBirch,
  ]);
  raisePoles(world, beside(RAILWAY, 26, 9), plan);
  raisePoles(world, beside(ROADS[0]?.places ?? [], 26, 6.5), plan);
}
