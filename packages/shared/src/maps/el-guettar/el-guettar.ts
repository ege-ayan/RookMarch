import { Team } from "#/team.ts";
import { GunKind } from "#/vehicles/fixed-gun.ts";
import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { Climate, type GameMap, MapId, type MapSide } from "../game-map.ts";
import { beside, plantAt, raisePoles } from "../kit/along.ts";
import { buildBases, vehiclesOf } from "../kit/bases.ts";
import { lineWithBags, pourBunker, roofTrench } from "../kit/fieldworks.ts";
import { buildStrongholds } from "../kit/outskirts.ts";
import { Front, plotOf } from "../kit/plot.ts";
import { Prop } from "../kit/props.ts";
import { reserve } from "../kit/reserve.ts";
import { SitePlan } from "../kit/site-plan.ts";
import { lightStreets, litterStreets } from "../kit/streets.ts";
import { growAll, type Placed, placeAll, strewProps } from "../kit/strew.ts";
import { growDeadTree, growOlive, growSprout, growThicket } from "../kit/trees.ts";
import { digPits, gunsIn, Heading, type Nest, spawnsAt } from "../layout.ts";
import { growPalm } from "../plants.ts";
import { ground, layLand } from "./land.ts";
import { BASES, HOTSPOTS, OUTSKIRTS, ROADS, STREETS, TANK_POSTS, TRACK, TRENCHES, WADI, ZONES } from "./plan.ts";
import { buildFort, buildMine, buildOasis, buildRuins, buildTown } from "./town.ts";

const { east, north, south, west } = Heading;

const NESTS: readonly Nest[] = [
  { kind: GunKind.flak, team: Team.allies, at: [344, 340], yaw: east, open: [-1, 0] },
  { kind: GunKind.flak, team: Team.allies, at: [346, 226], yaw: east, open: [-1, 0] },
  { kind: GunKind.flak, team: Team.allies, at: [352, 452], yaw: east, open: [-1, 0] },
  { kind: GunKind.flak, team: Team.axis, at: [688, 336], yaw: west, open: [1, 0] },
  { kind: GunKind.flak, team: Team.axis, at: [694, 234], yaw: west, open: [1, 0] },
  { kind: GunKind.flak, team: Team.axis, at: [668, 452], yaw: west, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.allies, at: [434, 306], yaw: east, open: [-1, 0] },
  { kind: GunKind.machineGun, team: Team.axis, at: [592, 328], yaw: west, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.allies, at: [386, 412], yaw: east, open: [-1, 0] },
  { kind: GunKind.machineGun, team: Team.axis, at: [640, 244], yaw: south, open: [0, -1] },
  { kind: GunKind.machineGun, team: Team.allies, at: [500, 228], yaw: north, open: [0, 1] },
  { kind: GunKind.machineGun, team: Team.axis, at: [524, 366], yaw: south, open: [0, -1] },
  { kind: GunKind.machineGun, team: Team.allies, at: [498, 146], yaw: east, open: [-1, 0] },
  { kind: GunKind.machineGun, team: Team.axis, at: [604, 462], yaw: west, open: [1, 0] },
  // On the hills over both roads.
  { kind: GunKind.heavy, team: Team.allies, at: [320, 424], yaw: east, open: null },
  { kind: GunKind.heavy, team: Team.axis, at: [694, 400], yaw: west, open: null },
  { kind: GunKind.heavy, team: Team.allies, at: [388, 250], yaw: east, open: null },
  { kind: GunKind.heavy, team: Team.axis, at: [624, 280], yaw: west, open: null },
];

const SIDES: readonly [MapSide, MapSide] = [
  { team: Team.allies, spawns: [spawnsAt(352, 318, east), spawnsAt(348, 206, east), spawnsAt(340, 470, east)] },
  { team: Team.axis, spawns: [spawnsAt(672, 326, west), spawnsAt(690, 220, west), spawnsAt(672, 470, west)] },
];

const PLACED: readonly Placed[] = [
  // Two columns met here, and nobody has cleared the road yet.
  [Prop.wreck, 368, 330],
  [Prop.wreck, 454, 372, Front.south],
  [Prop.wreck, 480, 384],
  [Prop.wreck, 560, 372],
  [Prop.wreck, 572, 382, Front.east],
  [Prop.wreck, 656, 330],
  [Prop.lorry, 380, 312],
  [Prop.lorry, 620, 330],
  [Prop.lorry, 610, 232, Front.east],
  [Prop.fallenPlane, 452, 398],
  [Prop.fallenPlane, 700, 290],
  [Prop.fallenPlane, 366, 214],
  [Prop.wire, 456, 392],
  [Prop.wire, 464, 394],
  [Prop.wire, 548, 394],
  [Prop.wire, 556, 392],
  [Prop.hedgehog, 436, 330],
  [Prop.hedgehog, 438, 338],
  [Prop.hedgehog, 588, 304],
  [Prop.hedgehog, 590, 296],
  [Prop.teeth, 440, 350],
  [Prop.teeth, 584, 350],
  [Prop.crates, 504, 206],
  [Prop.drums, 520, 206],
  [Prop.boat, 392, 418],
];

/** The war in Tunisia in the spring of 1943: a town of clay between bare hills, and the only water for miles. */
export const EL_GUETTAR: GameMap = {
  id: MapId.elGuettar,
  name: "El Guettar",
  climate: Climate.desert,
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
    ways: [...STREETS, ...ROADS, { places: TRACK, width: 6 }],
    bases: BASES,
    sides: SIDES,
    hotspots: HOTSPOTS,
    tankPosts: TANK_POSTS,
    nests: NESTS,
    outskirts: OUTSKIRTS,
  });
  buildTown(world, plan);
  buildFort(world, plan);
  buildMine(world, plan);
  buildRuins(world, plan);
  buildOasis(world, plan);
  buildBases(world, plan, BASES);
  buildStrongholds(world, plan, OUTSKIRTS.strongholds);
  placeAll(world, plan, PLACED);
  fortify(world, plan);
  const clear = [...TANK_POSTS, ...HOTSPOTS, ...NESTS.map(({ at }) => at)];
  litterStreets(world, ROADS, {
    kinds: [Prop.wreck, Prop.crates, Prop.drums, Prop.lorry, Prop.boulder],
    every: 34,
    clear,
  });
  strewProps(world, plan, { within: [330, 170, 360, 320], spacing: 21, seed: 4, share: () => 60 }, [
    Prop.boulder,
    Prop.boulder,
    Prop.crates,
    Prop.drums,
    Prop.shells,
    Prop.hedgehog,
    Prop.wreck,
  ]);
  strewProps(world, plan, { within: [120, 20, 784, 600], spacing: 30, seed: 6, share: () => 45 }, [Prop.boulder]);
  plant(world, plan);
  lightStreets(world, STREETS, 22);
  digPits(world, NESTS);
}

function fortify(world: VoxelWorld, plan: SitePlan): void {
  for (const places of TRENCHES) {
    lineWithBags(world, [...beside(places, 0.5, 1.6)]);
    plan.takeWay(places, 5);
  }
  roofTrench(world, plan, [332, 420], Material.sand);
  roofTrench(world, plan, [681, 384], Material.sand);
  for (const [lot, front] of [
    [[356, 262, 7, 8], Front.east],
    [[660, 262, 7, 8], Front.west],
    [[318, 392, 7, 8], Front.east],
    [[690, 372, 7, 8], Front.west],
    [[556, 116, 8, 7], Front.south],
  ] as const) {
    plan.take(lot, 2);
    pourBunker(plotOf(world, lot, front), Material.sand);
  }
}

function plant(world: VoxelWorld, plan: SitePlan): void {
  growAll(world, plan, { within: [360, 380, 84, 90], spacing: 6.5, seed: 21, share: () => 72 }, [
    growPalm,
    growPalm,
    growPalm,
    growThicket,
    growOlive,
  ]);
  growAll(world, plan, { within: [448, 238, 128, 116], spacing: 9, seed: 22, share: () => 50 }, [
    growPalm,
    growThicket,
  ]);
  plantAt(world, beside(WADI, 11, 9, -9), growPalm, plan);
  // Olives in rows, on what the wadi waters in spring.
  growAll(world, plan, { within: [440, 404, 70, 60], spacing: 9, seed: 23, share: () => 90 }, [growOlive]);
  growAll(world, plan, { within: [540, 190, 70, 20], spacing: 9, seed: 24, share: () => 90 }, [growOlive]);
  growAll(world, plan, { within: [10, 10, 1000, 620], spacing: 15, seed: 25, share: () => 42 }, [
    growSprout,
    growThicket,
    growSprout,
    growDeadTree,
    growSprout,
  ]);
  raisePoles(world, beside(TRACK, 22, 5), plan);
}
