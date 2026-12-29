import { Team } from "#/team.ts";
import { GunKind } from "#/vehicles/fixed-gun.ts";
import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { Climate, type GameMap, MapId, type MapSide } from "../game-map.ts";
import { beside, Fence, fenceAlong, plantAt } from "../kit/along.ts";
import { buildBases, vehiclesOf } from "../kit/bases.ts";
import { heapAlong, lineWithBags, pourBunker } from "../kit/fieldworks.ts";
import { buildStrongholds } from "../kit/outskirts.ts";
import { Front, plotOf } from "../kit/plot.ts";
import { Prop } from "../kit/props.ts";
import { reserve } from "../kit/reserve.ts";
import { SitePlan, strewn } from "../kit/site-plan.ts";
import { lightStreets, litterStreets } from "../kit/streets.ts";
import { growAll, type Placed, placeAll, strewProps } from "../kit/strew.ts";
import { fellTrunk, growDeadTree, growOak, growThicket, leaveStump } from "../kit/trees.ts";
import { digPits, gunsIn, Heading, type Nest, spawnsAt } from "../layout.ts";
import { rolling } from "../terrain.ts";
import { buildCity, buildRiver } from "./city.ts";
import { ground, layLand } from "./land.ts";
import { BASES, DITCH, HOTSPOTS, OUTSKIRTS, PATHS, SPREE, STREETS, TANK_POSTS, TRENCHES, ZONES } from "./plan.ts";

const { east, north, west } = Heading;

const NESTS: readonly Nest[] = [
  { kind: GunKind.flak, team: Team.comintern, at: [340, 386], yaw: east, open: [-1, 0] },
  { kind: GunKind.flak, team: Team.comintern, at: [380, 284], yaw: east, open: [-1, 0] },
  { kind: GunKind.flak, team: Team.comintern, at: [372, 462], yaw: east, open: [-1, 0] },
  { kind: GunKind.flak, team: Team.axis, at: [668, 422], yaw: west, open: [1, 0] },
  { kind: GunKind.flak, team: Team.axis, at: [560, 380], yaw: west, open: [1, 0] },
  { kind: GunKind.flak, team: Team.axis, at: [594, 252], yaw: west, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.axis, at: [534, 312], yaw: west, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.axis, at: [534, 334], yaw: west, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.comintern, at: [486, 348], yaw: east, open: [-1, 0] },
  { kind: GunKind.machineGun, team: Team.comintern, at: [420, 392], yaw: east, open: [-1, 0] },
  { kind: GunKind.machineGun, team: Team.axis, at: [626, 388], yaw: west, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.axis, at: [626, 420], yaw: west, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.comintern, at: [438, 214], yaw: east, open: [-1, 0] },
  { kind: GunKind.machineGun, team: Team.axis, at: [462, 204], yaw: north, open: [0, 1] },
  { kind: GunKind.heavy, team: Team.comintern, at: [430, 416], yaw: east, open: null },
  { kind: GunKind.heavy, team: Team.comintern, at: [436, 256], yaw: east, open: null },
  { kind: GunKind.heavy, team: Team.axis, at: [594, 418], yaw: west, open: null },
  { kind: GunKind.heavy, team: Team.axis, at: [668, 384], yaw: west, open: null },
];

const SIDES: readonly [MapSide, MapSide] = [
  { team: Team.comintern, spawns: [spawnsAt(350, 346, east), spawnsAt(346, 442, east), spawnsAt(356, 246, east)] },
  { team: Team.axis, spawns: [spawnsAt(684, 312, west), spawnsAt(684, 450, west), spawnsAt(684, 252, west)] },
];

const PLACED: readonly Placed[] = [
  // The square before the parliament.
  [Prop.wreck, 506, 300],
  [Prop.wreck, 530, 356, Front.east],
  [Prop.wreck, 512, 366],
  [Prop.fieldGun, 520, 316, Front.south],
  [Prop.fieldGun, 536, 296, Front.south],
  [Prop.sandbags, 522, 328, Front.west],
  [Prop.hedgehog, 510, 340],
  [Prop.hedgehog, 516, 346],
  [Prop.hedgehog, 506, 334],
  [Prop.wire, 508, 288],
  [Prop.wire, 516, 280],
  [Prop.wire, 508, 356],
  [Prop.crates, 530, 326],
  [Prop.statue, 512, 306],
  // The great axis, on which aircraft landed at the end.
  [Prop.fallenPlane, 480, 396],
  [Prop.wreck, 380, 410],
  [Prop.wreck, 466, 410, Front.south],
  [Prop.wreck, 560, 398],
  [Prop.bus, 520, 411],
  [Prop.tram, 604, 372, Front.east],
  [Prop.tram, 604, 440, Front.east],
  [Prop.barricade, 590, 398, Front.east],
  [Prop.barricade, 590, 410, Front.east],
  [Prop.teeth, 430, 398, Front.east],
  // Behind the gate.
  [Prop.wreck, 640, 412],
  [Prop.bus, 660, 397],
  [Prop.car, 634, 384],
  [Prop.car, 640, 426],
  [Prop.sandbags, 630, 402, Front.west],
  [Prop.column, 672, 380],
  [Prop.column, 672, 428],
  [Prop.bench, 650, 384],
  [Prop.bench, 654, 426],
  [Prop.tram, 684, 372, Front.east],
  [Prop.barricade, 690, 398, Front.east],
  [Prop.barricade, 690, 411, Front.east],
  [Prop.wreck, 720, 408],
  [Prop.bus, 736, 397],
];

const STREET = [
  Prop.rubble,
  Prop.car,
  Prop.wreck,
  Prop.beams,
  Prop.barricade,
  Prop.rubble,
  Prop.hedgehog,
  Prop.bus,
  Prop.sandbags,
  Prop.column,
];
const PARK = [
  Prop.crates,
  Prop.shells,
  Prop.fieldGun,
  Prop.hedgehog,
  Prop.wire,
  Prop.bench,
  Prop.wreck,
  Prop.cross,
  Prop.statue,
];

/** The end of the war in Europe: the parliament, the gate and the park, at the end of April 1945. */
export const BERLIN: GameMap = {
  id: MapId.berlin,
  name: "Berlin",
  climate: Climate.smoke,
  sides: SIDES,
  ground,
  build,
  ...vehiclesOf(BASES, [Team.comintern, Team.axis]),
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
    ways: [...STREETS, ...PATHS, { places: SPREE, width: 32 }, { places: DITCH, width: 9 }],
    bases: BASES,
    sides: SIDES,
    hotspots: HOTSPOTS,
    tankPosts: TANK_POSTS,
    nests: NESTS,
    outskirts: OUTSKIRTS,
  });
  buildCity(world, plan);
  buildRiver(world, plan);
  buildBases(world, plan, BASES);
  buildStrongholds(world, plan, OUTSKIRTS.strongholds);
  placeAll(world, plan, PLACED);
  for (const places of TRENCHES) {
    lineWithBags(world, [...beside(places, 0.5, 1.6)]);
    plan.takeWay(places, 5);
  }
  for (const [lot, front] of [
    [[366, 332, 8, 7], Front.east],
    [[428, 460, 7, 8], Front.east],
    [[586, 366, 8, 7], Front.west],
    [[534, 246, 8, 7], Front.west],
  ] as const) {
    plan.take(lot, 2);
    pourBunker(plotOf(world, lot, front), Material.soil);
  }
  const clear = [...TANK_POSTS, ...HOTSPOTS, ...NESTS.map(({ at }) => at)];
  litterStreets(world, STREETS.slice(2), { kinds: STREET, every: 9, clear });
  strewProps(world, plan, { within: [234, 236, 214, 320], spacing: 19, seed: 31, share: () => 60 }, PARK);
  strewProps(world, plan, { within: [452, 60, 360, 520], spacing: 10, seed: 32, share: () => 65 }, [
    Prop.rubble,
    Prop.beams,
    Prop.crates,
    Prop.drums,
    Prop.car,
    Prop.woodpile,
    Prop.shells,
  ]);
  plant(world, plan);
  lightStreets(world, STREETS, 30);
  digPits(world, NESTS);
}

function plant(world: VoxelWorld, plan: SitePlan): void {
  // Four winters of firewood and a month of shells have left little of the park.
  growAll(world, plan, { within: [230, 232, 220, 330], spacing: 7, seed: 41, share: () => 62 }, [
    leaveStump,
    leaveStump,
    growDeadTree,
    fellTrunk,
    growThicket,
    growDeadTree,
  ]);
  plantAt(
    world,
    beside(
      [
        [230, 404],
        [600, 404],
      ],
      12,
      11.5,
      -11.5,
    ),
    leaveStump,
    plan,
  );
  plantAt(
    world,
    beside(
      [
        [692, 404],
        [820, 404],
      ],
      11,
      7.4,
      -7.4,
    ),
    growDeadTree,
  );
  const thick = (x: number, z: number): number => (rolling(x * 2, z * 2 + 300, 70) > 0.5 ? 75 : 10);
  growAll(world, plan, { within: [6, 6, 366, 628], spacing: 9, seed: 42, share: thick }, [
    growOak,
    growDeadTree,
    growThicket,
  ]);
  growAll(world, plan, { within: [816, 6, 202, 628], spacing: 9, seed: 43, share: thick }, [growOak, growDeadTree]);
  growAll(world, plan, { within: [376, 4, 440, 56], spacing: 9, seed: 44, share: thick }, [growOak, growDeadTree]);
  growAll(world, plan, { within: [376, 586, 440, 50], spacing: 9, seed: 45, share: thick }, [growOak, growThicket]);
  fenceAlong(
    world,
    [
      [446, 420],
      [446, 560],
    ],
    Fence.iron,
    [
      [446, 484],
      [446, 540],
    ],
  );
  const rubble = [...strewn({ within: [452, 60, 360, 520], spacing: 17, seed: 46 })].flatMap(([x, z]) =>
    plan.isFree(x, z, 2) ? [[x, z] as const] : [],
  );
  heapAlong(world, rubble, Material.rubble);
}
