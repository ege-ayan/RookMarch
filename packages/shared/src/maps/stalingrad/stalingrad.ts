import { Team } from "#/team.ts";
import { GunKind } from "#/vehicles/fixed-gun.ts";
import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { Climate, type GameMap, MapId } from "../game-map.ts";
import { beside, plantAt, raisePoles } from "../kit/along.ts";
import { buildBases, takeBases, vehiclesOf } from "../kit/bases.ts";
import { heapAlong, lineWithBags, pourBunker, roofTrench } from "../kit/fieldworks.ts";
import { buildStrongholds, takeOutskirts } from "../kit/outskirts.ts";
import { Front, plotOf } from "../kit/plot.ts";
import { Prop } from "../kit/props.ts";
import { SitePlan, strewn } from "../kit/site-plan.ts";
import { lightStreets, litterStreets, takeStreets } from "../kit/streets.ts";
import { growAll, keepFree, type Placed, placeAll, strewProps } from "../kit/strew.ts";
import { fellTrunk, growDeadTree, leaveStump } from "../kit/trees.ts";
import { digPits, gunsIn, Heading, inBlocks, type Nest, spawnsAt } from "../layout.ts";
import { growBareTree, growPine, growSapling } from "../plants.ts";
import { letItSnow } from "../snow.ts";
import { rolling } from "../terrain.ts";
import { buildCity, buildRiver } from "./city.ts";
import { ground, layLand } from "./land.ts";
import { BASES, HOTSPOTS, ICE_ROAD, OUTSKIRTS, ROADS, STREETS, TANK_POSTS, TRENCHES, ZONES } from "./plan.ts";

const { east, north, south, west } = Heading;

const NESTS: readonly Nest[] = [
  { kind: GunKind.flak, team: Team.axis, at: [322, 296], yaw: east, open: [-1, 0] },
  { kind: GunKind.flak, team: Team.axis, at: [326, 420], yaw: east, open: [-1, 0] },
  { kind: GunKind.flak, team: Team.axis, at: [330, 228], yaw: east, open: [-1, 0] },
  { kind: GunKind.flak, team: Team.comintern, at: [700, 344], yaw: west, open: [1, 0] },
  { kind: GunKind.flak, team: Team.comintern, at: [694, 270], yaw: west, open: [1, 0] },
  { kind: GunKind.flak, team: Team.comintern, at: [696, 448], yaw: west, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.axis, at: [464, 292], yaw: east, open: [-1, 0] },
  { kind: GunKind.machineGun, team: Team.comintern, at: [562, 350], yaw: west, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.comintern, at: [604, 186], yaw: south, open: [0, -1] },
  { kind: GunKind.machineGun, team: Team.axis, at: [428, 384], yaw: south, open: [0, -1] },
  { kind: GunKind.machineGun, team: Team.axis, at: [430, 252], yaw: north, open: [0, 1] },
  { kind: GunKind.machineGun, team: Team.comintern, at: [650, 284], yaw: west, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.comintern, at: [650, 420], yaw: west, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.axis, at: [362, 152], yaw: east, open: [-1, 0] },
  { kind: GunKind.heavy, team: Team.axis, at: [390, 214], yaw: east, open: null },
  { kind: GunKind.heavy, team: Team.axis, at: [394, 376], yaw: east, open: null },
  { kind: GunKind.heavy, team: Team.comintern, at: [660, 304], yaw: west, open: null },
  { kind: GunKind.heavy, team: Team.comintern, at: [656, 448], yaw: west, open: null },
];

const PLACED: readonly Placed[] = [
  // The square.
  [Prop.wreck, 480, 344],
  [Prop.wreck, 546, 296, Front.south],
  [Prop.tram, 540, 320, Front.east],
  [Prop.barricade, 470, 320, Front.east],
  [Prop.barricade, 470, 306, Front.east],
  [Prop.barricade, 556, 312, Front.east],
  [Prop.barricade, 556, 330, Front.east],
  [Prop.fieldGun, 530, 338],
  [Prop.sandbags, 498, 296],
  [Prop.sandbags, 526, 298, Front.south],
  [Prop.sandbags, 498, 340, Front.south],
  [Prop.column, 462, 286],
  [Prop.column, 562, 288],
  [Prop.column, 462, 352],
  [Prop.bench, 502, 308, Front.east],
  [Prop.bench, 522, 308, Front.west],
  [Prop.lorry, 486, 290],
  [Prop.car, 552, 346],
  [Prop.fallenPlane, 488, 320],
  // Before Pavlov's house.
  [Prop.wreck, 594, 218],
  [Prop.wreck, 620, 196, Front.east],
  [Prop.wire, 594, 192],
  [Prop.wire, 602, 192],
  [Prop.wire, 612, 192],
  [Prop.wire, 620, 212, Front.east],
  [Prop.hedgehog, 588, 200],
  [Prop.hedgehog, 592, 208],
  [Prop.hedgehog, 616, 220],
  [Prop.statue, 610, 216],
  [Prop.sandbags, 596, 183],
  [Prop.sandbags, 616, 183],
  // The goods yard and the railway.
  [Prop.wagon, 408.25, 384, Front.east],
  [Prop.wagon, 408.25, 392, Front.east],
  [Prop.wagon, 408.25, 412, Front.east],
  [Prop.wagon, 418.25, 404, Front.east],
  [Prop.flatWagon, 418.25, 384, Front.east],
  [Prop.wagon, 413.25, 330, Front.east],
  [Prop.wagon, 413.25, 322, Front.east],
  [Prop.wagon, 413.25, 300, Front.east],
  [Prop.locomotive, 413.25, 250, Front.east],
  [Prop.wagon, 413.25, 236, Front.east],
  [Prop.wagon, 408.25, 200, Front.east],
  [Prop.wagon, 408.25, 192, Front.east],
  [Prop.flatWagon, 418.25, 176, Front.east],
  [Prop.wagon, 418.25, 140, Front.east],
  [Prop.locomotive, 408.25, 490, Front.west],
  [Prop.wagon, 408.25, 508, Front.east],
  [Prop.wagon, 408.25, 516, Front.east],
  [Prop.wagon, 418.25, 540, Front.east],
  [Prop.coal, 434, 410],
  [Prop.crates, 430, 392],
  [Prop.bales, 434, 388],
  [Prop.crates, 422, 410],
  [Prop.logs, 436, 420],
  [Prop.reel, 426, 414],
  // On the ice.
  [Prop.lorry, 736, 328, Front.south],
  [Prop.wreck, 770, 312],
  [Prop.sledge, 726, 310],
  [Prop.fallenPlane, 760, 360],
  [Prop.boat, 698, 306],
  [Prop.boat, 698, 362],
  [Prop.boat, 700, 226, Front.east],
];

const RUINED_STREET = [
  Prop.rubble,
  Prop.car,
  Prop.wreck,
  Prop.beams,
  Prop.barricade,
  Prop.crates,
  Prop.drums,
  Prop.sandbags,
];
const RUBBISH = [Prop.rubble, Prop.beams, Prop.crates, Prop.drums, Prop.shells, Prop.girders, Prop.woodpile, Prop.reel];
const FIELD = [Prop.wreck, Prop.cross, Prop.hedgehog, Prop.shells, Prop.wire, Prop.boulder, Prop.fieldGun, Prop.sledge];

const SPAWNS = {
  axis: [spawnsAt(354, 300, east), spawnsAt(336, 276, east), spawnsAt(338, 460, east)],
  comintern: [spawnsAt(684, 330, west), spawnsAt(682, 258, west), spawnsAt(684, 400, west)],
} as const;

/** The city on the Volga in the winter of 1942: factories, ruins and a river that carries tanks. */
export const STALINGRAD: GameMap = {
  id: MapId.stalingrad,
  name: "Stalingrad",
  climate: Climate.winter,
  sides: [
    { team: Team.axis, spawns: SPAWNS.axis },
    { team: Team.comintern, spawns: SPAWNS.comintern },
  ],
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
  takeStreets(plan, [...STREETS, ...ROADS, { places: ICE_ROAD, width: 10 }]);
  plan.take([403, 40, 22, 560]);
  takeBases(plan, BASES);
  const places = [...SPAWNS.axis, ...SPAWNS.comintern].flatMap((area) => area.places);
  keepFree(plan, places, 4);
  keepFree(plan, [...HOTSPOTS, ...TANK_POSTS], 3);
  keepFree(
    plan,
    NESTS.map(({ at }) => at),
    6,
  );
  takeOutskirts(plan, OUTSKIRTS);
  buildCity(world, plan);
  buildRiver(world, plan);
  buildBases(world, plan, BASES);
  buildStrongholds(world, plan, OUTSKIRTS.strongholds);
  placeAll(world, plan, PLACED);
  fortify(world, plan);
  litterStreets(world, STREETS, {
    kinds: RUINED_STREET,
    every: 9,
    clear: [...TANK_POSTS, ...HOTSPOTS, ...NESTS.map(({ at }) => at)],
  });
  strewProps(world, plan, { within: [426, 66, 236, 508], spacing: 11, seed: 5, share: () => 60 }, RUBBISH);
  strewProps(world, plan, { within: [250, 90, 150, 470], spacing: 22, seed: 9, share: () => 55 }, FIELD);
  plant(world, plan);
  letItSnow(world, inBlocks([270, 50]), inBlocks([880, 590]));
  lightStreets(world, STREETS, 34);
  digPits(world, NESTS);
}

function fortify(world: VoxelWorld, plan: SitePlan): void {
  for (const places of TRENCHES) {
    lineWithBags(world, [...beside(places, 0.5, 1.6)]);
    plan.takeWay(places, 5);
  }
  for (const place of [
    [338, 144],
    [382, 162],
    [358, 162],
    [299, 344],
  ] as const) {
    roofTrench(world, plan, place, Material.snow);
  }
  for (const [lot, front] of [
    [[372, 206, 8, 7], Front.east],
    [[652, 318, 7, 8], Front.west],
    [[646, 550, 8, 7], Front.west],
    [[386, 118, 8, 7], Front.east],
  ] as const) {
    plan.take(lot, 2);
    pourBunker(plotOf(world, lot, front), Material.snow);
  }
}

function plant(world: VoxelWorld, plan: SitePlan): void {
  // What the shells have left of the parks, and the trees along the streets.
  growAll(world, plan, { within: [400, 60, 262, 520], spacing: 12, seed: 3, share: () => 55 }, [
    growBareTree,
    growDeadTree,
    leaveStump,
    fellTrunk,
  ]);
  growAll(world, plan, { within: [316, 130, 76, 90], spacing: 10, seed: 8, share: () => 45 }, [
    leaveStump,
    growDeadTree,
  ]);
  const thick = (x: number, z: number): number => (rolling(x * 2 + 500, z * 2, 70) > 0.52 ? 85 : 12);
  growAll(world, plan, { within: [788, 6, 230, 628], spacing: 8, seed: 11, share: thick }, [
    growPine,
    growPine,
    growSapling,
    growBareTree,
  ]);
  growAll(world, plan, { within: [4, 6, 330, 628], spacing: 11, seed: 13, share: (x, z) => thick(x, z) * 0.6 }, [
    growBareTree,
    growPine,
    growSapling,
    growSapling,
  ]);
  growAll(world, plan, { within: [400, 4, 330, 56], spacing: 9, seed: 17, share: () => 60 }, [growBareTree, growPine]);
  growAll(world, plan, { within: [400, 580, 300, 56], spacing: 9, seed: 18, share: () => 60 }, [
    growBareTree,
    growPine,
  ]);
  plantAt(
    world,
    beside(
      [
        [662, 170],
        [662, 560],
      ],
      17,
      0,
    ),
    growBareTree,
    plan,
  );
  raisePoles(world, beside(ROADS[0]?.places ?? [], 24, 6), plan);
  heapAlong(
    world,
    [...strewn({ within: [430, 66, 224, 508], spacing: 16, seed: 23 })].flatMap(([x, z]) =>
      plan.isFree(x, z, 2) ? [[x, z] as const] : [],
    ),
    Material.rubble,
  );
}
