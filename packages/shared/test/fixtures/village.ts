import { buildBunker, buildChurch, buildHouse, type HousePlan, raiseLampPost, Side } from "#/maps/buildings.ts";
import {
  type Breach,
  BreachKind,
  Climate,
  type EngineSite,
  type FlatPlace,
  type GameMap,
  MapId,
  type SpawnArea,
  type StoreSite,
  type VehicleStand,
} from "#/maps/game-map.ts";
import { buildPit, layGround, PIT_BLOCKS, pave } from "#/maps/groundwork.ts";
import { sitesFrom } from "#/maps/kit/night-sites.ts";
import { Heading } from "#/maps/layout.ts";
import { growBush, growTree } from "#/maps/plants.ts";
import { groundHeight, scatter } from "#/maps/terrain.ts";
import { EngineKind } from "#/night/engines.ts";
import { StoreKind } from "#/night/stores.ts";
import { StrongholdKind } from "#/strongholds.ts";
import { Team } from "#/team.ts";
import { GunKind } from "#/vehicles/fixed-gun.ts";
import { PlaneKind } from "#/vehicles/plane-kinds.ts";
import { TankKind } from "#/vehicles/tank-kinds.ts";
import { BLOCK_METRES, CRATER_BLOCKS, WORLD_BLOCKS } from "#/world/dimensions.ts";
import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

/** The level the village stands on, in blocks. */
const VILLAGE_LEVEL = 40;
/** Where the two roads meet, in blocks. */
const MIDDLE = { x: 512, z: 320 } as const;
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

/** For the night: ammunition where everybody starts, and the rest against the houses all around. Metres from the middle. */
const { store, engine } = sitesFrom({
  x: MIDDLE.x * BLOCK_METRES,
  z: MIDDLE.z * BLOCK_METRES,
  level: VILLAGE_LEVEL,
});
const STORES: readonly StoreSite[] = [
  store(StoreKind.ammunition, [4.5, -4], Heading.south),
  store(StoreKind.ammunition, [-15, 4], Heading.north),
  store(StoreKind.guns, [-7.5, -11.2], Heading.south),
  store(StoreKind.bar, [30.2, 6.2], Heading.north),
  store(StoreKind.polisher, [-26, 6.2], Heading.north),
  store(StoreKind.blades, [-15.8, -11.2], Heading.south),
  store(StoreKind.inventor, [8.6, -11.2], Heading.south),
  store(StoreKind.mason, [-32.5, -11.2], Heading.south),
  store(StoreKind.quartermaster, [35, 6.5], Heading.west),
  store(StoreKind.telephone, [36, -6], Heading.west),
  store(StoreKind.crate, [-20, -5.5], Heading.south),
  store(StoreKind.crate, [-5, 20], Heading.east),
  store(StoreKind.crate, [26, -8], Heading.south),
];

/** A trap across each of the four roads. */
const ENGINES: readonly EngineSite[] = [
  engine({ kind: EngineKind.generator, name: "Generator", at: [36.5, 4], yaw: Heading.west }),
  engine({
    kind: EngineKind.fence,
    name: "West road wires",
    at: [-23.4, -4],
    yaw: Heading.north,
    reach: [
      [-24, -2.5],
      [-22.8, 2.5],
    ],
  }),
  engine({
    kind: EngineKind.chandelier,
    name: "North road lamps",
    at: [4, -22.4],
    yaw: Heading.east,
    reach: [
      [-2.5, -23],
      [2.5, -21.8],
    ],
  }),
  engine({
    kind: EngineKind.fence,
    name: "East road wires",
    at: [26.6, -4],
    yaw: Heading.north,
    reach: [
      [26, -2.5],
      [27.2, 2.5],
    ],
  }),
  engine({
    kind: EngineKind.burner,
    name: "South road burner",
    at: [4, 22.6],
    yaw: Heading.east,
    reach: [
      [-2.5, 22],
      [2.5, 23.2],
    ],
  }),
  engine({ kind: EngineKind.well, name: "Village pump", at: [-12, -7.5], yaw: Heading.south }),
  engine({ kind: EngineKind.gunner, name: "Crossroads gunner", at: [10, -6.5], yaw: Heading.south }),
  engine({ kind: EngineKind.gunner, name: "Orchard gunner", at: [-5.5, 6.5], yaw: Heading.south }),
  engine({ kind: EngineKind.bell, name: "Church bell", at: [14, 4.5], yaw: Heading.north }),
  engine({ kind: EngineKind.organ, name: "Fairground organ", at: [18, -8], yaw: Heading.south }),
  engine({ kind: EngineKind.lift, name: "Way to the bunker", at: [-34, 4], yaw: Heading.north, exit: [34, 0.2, -4] }),
];

/** All around the crossroads, some near and some far. Metres from the middle. */
const BREACHES: readonly Breach[] = [
  [-14, 0],
  [14, 0],
  [0, -14],
  [0, 14],
  [-24, 0],
  [24, 0],
  [0, -26],
  [0, 26],
  [-20, 20],
  [20, 20],
  [22, -21],
  [-36, -2],
].map(([east = 0, south = 0]) => ({
  kind: BreachKind.ground,
  feet: [MIDDLE.x * BLOCK_METRES + east, VILLAGE_LEVEL * BLOCK_METRES, MIDDLE.z * BLOCK_METRES + south],
  yaw: 0,
}));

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

/**
 * A village where two roads meet, for tests alone: it is small, and has something of everything. It goes by the
 * number of a real map, as packets know no others.
 */
export const VILLAGE: GameMap = {
  id: MapId.mortain,
  name: "Test village",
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
  supplies: [inMetres([0, -34]), inMetres([2, 40])],
  strongholds: [
    { kind: StrongholdKind.hospital, at: inMetres([-24, -34]) },
    { kind: StrongholdKind.armoury, at: inMetres([24, -34]) },
  ],
  cars: [
    { kind: TankKind.car, make: Team.allies, at: inMetres([-58, -20]), yaw: Heading.east },
    { kind: TankKind.car, make: Team.axis, at: inMetres([60, 16]), yaw: Heading.west },
  ],
  tankPosts: TANK_POSTS.map(inMetres),
  night: {
    area: { x: 204, z: 108, width: 104, depth: 104 },
    start: { yaw: 0, places: [inMetres([-3, 3]), inMetres([3, 3]), inMetres([-3, -3]), inMetres([3, -3])] },
    breaches: BREACHES,
    stores: STORES,
    doors: [],
    engines: ENGINES,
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
