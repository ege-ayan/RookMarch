import { StoreKind } from "../night/stores.ts";
import { Team } from "../team.ts";
import { GunKind } from "../vehicles/fixed-gun.ts";
import { PlaneKind } from "../vehicles/plane-kinds.ts";
import { TankKind } from "../vehicles/tank-kinds.ts";
import { BLOCK_METRES, CRATER_BLOCKS, WORLD_BLOCKS } from "../world/dimensions.ts";
import { Material } from "../world/material.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import { buildBunker, buildChurch, buildHouse, type HousePlan, raiseLampPost, Side } from "./buildings.ts";
import {
  Climate,
  type FlatPlace,
  type GameMap,
  MapId,
  type SpawnArea,
  type StoreSite,
  type VehicleStand,
} from "./game-map.ts";
import { buildPit, layGround, PIT_BLOCKS, pave } from "./groundwork.ts";
import { growBush, growTree } from "./plants.ts";
import { groundHeight, scatter } from "./terrain.ts";

/** The level the village stands on, in blocks. */
const VILLAGE_LEVEL = 40;
/** Where the two roads meet, in blocks. */
const MIDDLE = { x: WORLD_BLOCKS.x / 2, z: WORLD_BLOCKS.z / 2 } as const;
/** Up to here from the middle the ground is level; from there it blends into the hills. */
const VILLAGE_RADIUS = 100;
const ROAD_BLOCKS = 150;
/** No tree stands this near to the village, where both teams start. */
const CLEARING_BLOCKS = 16;

const HOUSES: readonly HousePlan[] = [
  { x: 478, z: 278, width: 20, depth: 18, storeys: 2, walls: Material.stone, door: Side.south },
  { x: 442, z: 280, width: 24, depth: 16, storeys: 1, walls: Material.plaster, door: Side.south },
  { x: 526, z: 276, width: 22, depth: 20, storeys: 2, walls: Material.brick, door: Side.south },
  { x: 560, z: 282, width: 18, depth: 14, storeys: 1, walls: Material.stone, door: Side.west },
  { x: 444, z: 334, width: 20, depth: 20, storeys: 2, walls: Material.plaster, door: Side.north },
  { x: 476, z: 336, width: 22, depth: 16, storeys: 1, walls: Material.brick, door: Side.north },
  { x: 556, z: 334, width: 20, depth: 18, storeys: 2, walls: Material.stone, door: Side.north },
];

type Stands<Kind> = readonly { kind: Kind; at: FlatPlace }[];
type OnBothSides<Kind> = readonly [west: Stands<Kind>, east: Stands<Kind>];

/** All places from here on are blocks east and south of the middle. Tanks come beside the road, which stays free. */
const TANKS_AT: OnBothSides<TankKind> = [
  [
    { kind: TankKind.medium, at: [-70, -9] },
    { kind: TankKind.heavy, at: [-70, -17] },
    { kind: TankKind.flak, at: [-60, 50] },
  ],
  [
    { kind: TankKind.medium, at: [62, -9] },
    { kind: TankKind.heavy, at: [62, -17] },
    { kind: TankKind.flak, at: [55, -48] },
  ],
];
/** High above these places. */
const PLANES_AT: OnBothSides<PlaneKind> = [
  [
    { kind: PlaneKind.fighter, at: [-84, 22] },
    { kind: PlaneKind.interceptor, at: [-46, -56] },
    { kind: PlaneKind.diveBomber, at: [-26, -68] },
  ],
  [
    { kind: PlaneKind.fighter, at: [82, 22] },
    { kind: PlaneKind.interceptor, at: [46, 56] },
    { kind: PlaneKind.diveBomber, at: [26, 68] },
  ],
];
/** The middle of each pit with a gun: flak stands behind, machine guns look along the street. */
const GUNS_AT: OnBothSides<GunKind> = [
  [
    { kind: GunKind.flak, at: [-94, -4] },
    { kind: GunKind.flak, at: [-70, 40] },
    { kind: GunKind.machineGun, at: [-44, -12] },
  ],
  [
    { kind: GunKind.flak, at: [80, -26] },
    { kind: GunKind.flak, at: [88, 40] },
    { kind: GunKind.machineGun, at: [38, 9] },
  ],
];

const LAMP_POSTS_AT: readonly FlatPlace[] = [
  [-7, -7],
  [6, 6],
  [-46, 6],
  [44, 6],
  [6, -34],
  [-7, 48],
];

/** None beside the trench. */
const SPAWN_ROWS = [0, -68, 44] as const;
const SPAWNS_PER_ROW = 4;
const SPAWN_SPACING = 3;

/** Streets, houses, the church, the trench and the bunker. */
const HOTSPOTS: readonly FlatPlace[] = [
  [0, 0],
  [-44, -4],
  [46, 2],
  [0, -34],
  [2, 40],
  [-24, -34],
  [-58, -32],
  [24, -34],
  [-58, 24],
  [-26, 24],
  [54, 24],
  [8, 11],
  [-86, -36],
  [-66, 0],
  [86, 0],
  [68, -30],
  [66, 34],
];

/** What a match for zones is about. */
const ZONES: readonly FlatPlace[] = [
  [-44, -4],
  [0, 0],
  [46, 2],
];

const [NORTH, SOUTH] = [0, Math.PI];
/** For the night: ammunition where everybody starts, and the rest against the houses all around. */
const STORES: readonly StoreSite[] = [
  { kind: StoreKind.ammunition, at: [9, -8], yaw: SOUTH },
  { kind: StoreKind.ammunition, at: [-30, 8], yaw: NORTH },
  { kind: StoreKind.guns, at: [-15, -22.5], yaw: SOUTH },
  { kind: StoreKind.rations, at: [60.5, 12.5], yaw: NORTH },
  { kind: StoreKind.armourer, at: [-52, 12.5], yaw: NORTH },
];

/** Along both roads and in the fields. */
const TANK_POSTS: readonly FlatPlace[] = [
  [-34, -3],
  [0, 0],
  [34, -3],
  [0, -48],
  [0, 50],
  [-30, -56],
  [36, -56],
  [-34, 48],
  [36, 46],
];

/** A village where two roads meet. It is small, for rooms with only a few people. */
export const CROSSROADS: GameMap = {
  id: MapId.crossroads,
  name: "Crossroads",
  climate: Climate.summer,
  // The Axis start in front of their bunker.
  sides: [
    { team: Team.allies, spawns: spawnsAt(-88) },
    { team: Team.axis, spawns: spawnsAt(73) },
  ],
  ground: villageGround,
  build: buildVillage,
  tanks: standsOf(TANKS_AT),
  planes: standsOf(PLANES_AT),
  guns: standsOf(GUNS_AT),
  hotspots: HOTSPOTS.map(inMetres),
  zones: ZONES.map(inMetres),
  tankPosts: TANK_POSTS.map(inMetres),
  night: {
    area: { x: 204, z: 108, width: 104, depth: 104 },
    start: { yaw: 0, places: [inMetres([-3, 3]), inMetres([3, 3]), inMetres([-3, -3]), inMetres([3, -3])] },
    stores: STORES.map(({ at, ...store }) => ({ ...store, at: inMetres(at) })),
    doors: [],
  },
};

function spawnsAt(x: number): SpawnArea[] {
  return SPAWN_ROWS.map((row) => ({
    yaw: westOrEast(x),
    places: Array.from({ length: SPAWNS_PER_ROW }, (_, index) =>
      inMetres([x, row + (index - (SPAWNS_PER_ROW - 1) / 2) * SPAWN_SPACING]),
    ),
  }));
}

/** Those of the first team first. All face the village. */
function standsOf<Kind>([west, east]: OnBothSides<Kind>): VehicleStand<Kind>[] {
  const standsFor = (team: Team, stands: Stands<Kind>): VehicleStand<Kind>[] =>
    stands.map(({ kind, at }) => ({ kind, make: team, at: inMetres(at), yaw: westOrEast(at[0]) }));
  return [...standsFor(Team.allies, west), ...standsFor(Team.axis, east)];
}

function inMetres([x, z]: FlatPlace): FlatPlace {
  return [(MIDDLE.x + x) * BLOCK_METRES, (MIDDLE.z + z) * BLOCK_METRES];
}

/** Into the village from there. */
function westOrEast(x: number): number {
  return (Math.sign(x) * Math.PI) / 2;
}

/** The level village, or the hills around it. */
function villageGround(x: number, z: number): number {
  const distance = Math.sqrt((x - MIDDLE.x) ** 2 + (z - MIDDLE.z) ** 2);
  const wildness = smooth((distance - VILLAGE_RADIUS) / 60);
  return Math.floor(VILLAGE_LEVEL + (groundHeight(x, z) - VILLAGE_LEVEL) * wildness);
}

function smooth(ratio: number): number {
  const clamped = Math.min(1, Math.max(0, ratio));
  return clamped * clamped * (3 - 2 * clamped);
}

function buildVillage(world: VoxelWorld): void {
  layGround(world, { surface: Material.grass, below: Material.soil });
  layRoads(world);
  for (const plan of HOUSES) {
    buildHouse(world, plan, VILLAGE_LEVEL);
  }
  buildChurch(world, { x: 520, z: 334 }, VILLAGE_LEVEL);
  for (const [x, z] of LAMP_POSTS_AT) {
    raiseLampPost(world, { x: MIDDLE.x + x, z: MIDDLE.z + z }, VILLAGE_LEVEL);
  }
  buildDefences(world);
  growHedges(world);
  growTrees(world);
}

function layRoads(world: VoxelWorld): void {
  for (let along = -ROAD_BLOCKS; along < ROAD_BLOCKS; along += 1) {
    for (let across = -5; across < 5; across += 1) {
      pave(world, MIDDLE.x + along, MIDDLE.z + across, Material.gravel);
      pave(world, MIDDLE.x + across, MIDDLE.z + along, Material.gravel);
    }
  }
}

function buildDefences(world: VoxelWorld): void {
  // A zigzag trench across the western field, deep enough to stand in unseen when crouching.
  for (let z = 260; z < 310; z += 1) {
    const x = 426 + (Math.floor(z / 8) % 2) * 2;
    world.fill({ from: [x, VILLAGE_LEVEL - CRATER_BLOCKS, z], to: [x + 6, VILLAGE_LEVEL, z + 1] }, Material.air);
    world.fill({ from: [x + 6, VILLAGE_LEVEL, z], to: [x + 8, VILLAGE_LEVEL + 1, z + 1] }, Material.sandbag);
  }
  // One block of rise per block, so that it can be walked out of at both ends.
  for (const end of [258, 310]) {
    world.fill({ from: [427, VILLAGE_LEVEL - 1, end], to: [433, VILLAGE_LEVEL, end + 2] }, Material.air);
  }
  world.fill({ from: [427, VILLAGE_LEVEL - 2, 259], to: [433, VILLAGE_LEVEL - 1, 260] }, Material.air);
  world.fill({ from: [427, VILLAGE_LEVEL - 2, 310], to: [433, VILLAGE_LEVEL - 1, 311] }, Material.air);
  buildBunker(world, { x: 590, z: 312 }, VILLAGE_LEVEL);
  for (const { kind, at } of GUNS_AT.flat()) {
    const reach = kind === GunKind.flak ? PIT_BLOCKS.flak : PIT_BLOCKS.nest;
    buildPit(world, { x: MIDDLE.x + at[0], z: MIDDLE.z + at[1], reach, open: [at[0] < 0 ? -1 : 1, 0] });
  }
  for (const [x, z] of [
    [496, 312],
    [528, 324],
    [470, 326],
  ] as const) {
    world.fill({ from: [x, VILLAGE_LEVEL, z], to: [x + 8, VILLAGE_LEVEL + 2, z + 2] }, Material.sandbag);
    world.fill({ from: [x, VILLAGE_LEVEL, z], to: [x + 2, VILLAGE_LEVEL + 2, z + 5] }, Material.sandbag);
  }
}

/** Hedges between the fields, with gaps to pass through. */
function growHedges(world: VoxelWorld): void {
  for (const line of [-160, -104, 104, 160]) {
    for (let along = -216; along < 216; along += 1) {
      const isRoad = Math.abs(along) < 9;
      const isGap = (along + 256) % 48 < 7;
      if (!(isRoad || isGap)) {
        growBush(world, MIDDLE.x + along, MIDDLE.z + line);
        growBush(world, MIDDLE.x + line, MIDDLE.z + along);
      }
    }
  }
}

function growTrees(world: VoxelWorld): void {
  const spacing = 22;
  for (let z = spacing; z < WORLD_BLOCKS.z - spacing; z += spacing) {
    for (let x = spacing; x < WORLD_BLOCKS.x - spacing; x += spacing) {
      const treeX = x + (scatter(x, z) % 13);
      const treeZ = z + (scatter(z, x) % 13);
      const isInVillage = (treeX - MIDDLE.x) ** 2 + (treeZ - MIDDLE.z) ** 2 < (VILLAGE_RADIUS + CLEARING_BLOCKS) ** 2;
      const isOnRoad = Math.abs(treeX - MIDDLE.x) < 12 || Math.abs(treeZ - MIDDLE.z) < 12;
      if (!(isInVillage || isOnRoad)) {
        growTree(world, treeX, treeZ);
      }
    }
  }
}
