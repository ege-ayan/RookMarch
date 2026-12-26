import { isFree, type Position } from "../movement/collision.ts";
import { PLAYER_HALF_WIDTH, STANDING } from "../movement/player.ts";
import { TEAMS, Team } from "../team.ts";
import { BLOCK_METRES, WORLD_BLOCKS } from "../world/dimensions.ts";
import { Material } from "../world/material.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import { buildBunker, buildChurch, buildHouse, type HousePlan, Side } from "./buildings.ts";
import { groundHeight, scatter } from "./terrain.ts";

/** The level the village stands on, in blocks. */
const VILLAGE_LEVEL = 28;
const CENTRE = WORLD_BLOCKS.x / 2;
/** No blast digs deeper than this into the ground, in blocks, and neither does the trench. */
export const CRATER_BLOCKS = 3;
/** Up to here from the centre the ground is level; from there it blends into the hills. */
const VILLAGE_RADIUS = 78;

const HOUSES: readonly HousePlan[] = [
  { x: 222, z: 214, width: 20, depth: 18, storeys: 2, walls: Material.stone, door: Side.south },
  { x: 186, z: 216, width: 24, depth: 16, storeys: 1, walls: Material.plaster, door: Side.south },
  { x: 270, z: 212, width: 22, depth: 20, storeys: 2, walls: Material.brick, door: Side.south },
  { x: 304, z: 218, width: 18, depth: 14, storeys: 1, walls: Material.stone, door: Side.west },
  { x: 188, z: 270, width: 20, depth: 20, storeys: 2, walls: Material.plaster, door: Side.north },
  { x: 220, z: 272, width: 22, depth: 16, storeys: 1, walls: Material.brick, door: Side.north },
  { x: 300, z: 270, width: 20, depth: 18, storeys: 2, walls: Material.stone, door: Side.north },
];

/** A Normandy village among fields: the map every room plays on for now. */
export function buildVillage(world: VoxelWorld): void {
  layGround(world);
  layRoads(world);
  for (const plan of HOUSES) {
    buildHouse(world, plan, VILLAGE_LEVEL);
  }
  buildChurch(world, { x: 264, z: 270 }, VILLAGE_LEVEL);
  buildDefences(world);
  growHedges(world);
  growTrees(world);
}

export type FlatPlace = readonly [x: number, z: number];

/** Where a team starts, and which way it looks then: into the village. */
export type SpawnArea = { places: readonly Position[]; yaw: number };

/** Blocks east of the middle. The Axis start in front of their bunker. */
const SPAWN_X: Readonly<Record<Team, number>> = { [Team.allies]: -88, [Team.axis]: 73 };
/** Across the road and in the fields on both sides of it, in blocks from the middle. */
const TANK_X: Readonly<Record<Team, number>> = { [Team.allies]: -70, [Team.axis]: 62 };
const TANK_ROWS = [-13, 10] as const;
/** Its aircraft, and the middle of each pit with a flak gun: blocks east and south of the middle. */
const PLANE_AT: Readonly<Record<Team, FlatPlace>> = { [Team.allies]: [-84, 22], [Team.axis]: [82, 22] };
const FLAKS_AT: Readonly<Record<Team, readonly FlatPlace[]>> = {
  [Team.allies]: [
    [-94, -4],
    [-70, 40],
  ],
  [Team.axis]: [
    [80, -26],
    [88, 40],
  ],
};
const SPAWN_ROWS = [0, -44, 44] as const;
const SPAWNS_PER_ROW = 4;
const SPAWN_SPACING = 3;

/** Allies start west of the village and the Axis east of it. There is a place for everyone in a team. */
export function villageSpawns(world: VoxelWorld, team: Team): SpawnArea {
  const x = (CENTRE + SPAWN_X[team]) * BLOCK_METRES;
  const places = SPAWN_ROWS.flatMap((row) =>
    Array.from({ length: SPAWNS_PER_ROW }, (_, index) => {
      const across = (index - (SPAWNS_PER_ROW - 1) / 2) * SPAWN_SPACING;
      return groundedAt(world, x, (CENTRE + row + across) * BLOCK_METRES);
    }),
  );
  return { places, yaw: westOrEast(SPAWN_X[team]) };
}

/** Where a team's tanks stand at first: in front of its soldiers, on both sides of the road. */
export function villageTanks(world: VoxelWorld, team: Team): SpawnArea {
  const x = (CENTRE + TANK_X[team]) * BLOCK_METRES;
  const places = TANK_ROWS.map((row) => groundedAt(world, x, (CENTRE + row) * BLOCK_METRES));
  return { places, yaw: westOrEast(TANK_X[team]) };
}

/** Where a team's aircraft waits, beside its tanks. */
export function villagePlanes(world: VoxelWorld, team: Team): SpawnArea {
  const [x, z] = PLANE_AT[team];
  return { places: [groundedAt(world, (CENTRE + x) * BLOCK_METRES, (CENTRE + z) * BLOCK_METRES)], yaw: westOrEast(x) };
}

/** The ground under each of a team's flak guns. */
export function villageFlaks(world: VoxelWorld, team: Team): SpawnArea {
  const places = FLAKS_AT[team].map(([x, z]) =>
    groundedAt(world, (CENTRE + x) * BLOCK_METRES, (CENTRE + z) * BLOCK_METRES),
  );
  return { places, yaw: westOrEast(PLANE_AT[team][0]) };
}

/** Places worth holding: streets, houses, the church, the trench and the bunker. In blocks from the middle. */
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

/** Where the fighting should be, in metres. All of these can be walked to. */
export function villageHotspots(): FlatPlace[] {
  return HOTSPOTS.map(([x, z]) => [(CENTRE + x) * BLOCK_METRES, (CENTRE + z) * BLOCK_METRES]);
}

/** Into the village from there. */
function westOrEast(x: number): number {
  return (Math.sign(x) * Math.PI) / 2;
}

/** The lowest place there with room to stand, looking up from the bottom of the deepest crater. */
function groundedAt(world: VoxelWorld, x: number, z: number): Position {
  let y = (VILLAGE_LEVEL - CRATER_BLOCKS) * BLOCK_METRES;
  while (!isFree(world, { feet: [x, y, z], halfWidth: PLAYER_HALF_WIDTH, height: STANDING.height })) {
    y += BLOCK_METRES;
  }
  return [x, y, z];
}

/** How many blocks of ground lie at a place: the level village, or the hills around it. */
export function villageGround(x: number, z: number): number {
  const distance = Math.sqrt((x - CENTRE) ** 2 + (z - CENTRE) ** 2);
  const wildness = smooth((distance - VILLAGE_RADIUS) / 60);
  return Math.floor(VILLAGE_LEVEL + (groundHeight(x, z) - VILLAGE_LEVEL) * wildness);
}

function smooth(ratio: number): number {
  const clamped = Math.min(1, Math.max(0, ratio));
  return clamped * clamped * (3 - 2 * clamped);
}

function layGround(world: VoxelWorld): void {
  world.fill({ from: [0, 0, 0], to: [WORLD_BLOCKS.x, 8, WORLD_BLOCKS.z] }, Material.core);
  for (let z = 0; z < WORLD_BLOCKS.z; z += 1) {
    for (let x = 0; x < WORLD_BLOCKS.x; x += 1) {
      const height = villageGround(x, z);
      world.fill({ from: [x, 8, z], to: [x + 1, height - 1, z + 1] }, Material.soil);
      world.fill({ from: [x, height - 1, z], to: [x + 1, height, z + 1] }, Material.grass);
    }
  }
}

function layRoads(world: VoxelWorld): void {
  const from = CENTRE - 150;
  const to = CENTRE + 150;
  for (let along = from; along < to; along += 1) {
    for (let across = CENTRE - 5; across < CENTRE + 5; across += 1) {
      pave(world, along, across);
      pave(world, across, along);
    }
  }
}

function pave(world: VoxelWorld, x: number, z: number): void {
  const height = villageGround(x, z);
  world.fill({ from: [x, height - 1, z], to: [x + 1, height, z + 1] }, Material.gravel);
}

function buildDefences(world: VoxelWorld): void {
  // A zigzag trench across the western field, deep enough to stand in unseen when crouching.
  for (let z = 196; z < 246; z += 1) {
    const x = 168 + (Math.floor(z / 8) % 2) * 3;
    world.fill({ from: [x, VILLAGE_LEVEL - CRATER_BLOCKS, z], to: [x + 5, VILLAGE_LEVEL, z + 1] }, Material.air);
    world.fill({ from: [x + 5, VILLAGE_LEVEL, z], to: [x + 7, VILLAGE_LEVEL + 1, z + 1] }, Material.sandbag);
  }
  // One block of rise per block, so that it can be walked out of at both ends.
  for (const end of [194, 246]) {
    world.fill({ from: [169, VILLAGE_LEVEL - 1, end], to: [175, VILLAGE_LEVEL, end + 2] }, Material.air);
  }
  world.fill({ from: [169, VILLAGE_LEVEL - 2, 195], to: [175, VILLAGE_LEVEL - 1, 196] }, Material.air);
  world.fill({ from: [169, VILLAGE_LEVEL - 2, 246], to: [175, VILLAGE_LEVEL - 1, 247] }, Material.air);
  buildBunker(world, { x: 334, z: 248 }, VILLAGE_LEVEL);
  for (const team of TEAMS) {
    for (const [x, z] of FLAKS_AT[team]) {
      buildFlakPit(world, CENTRE + x, CENTRE + z, Math.sign(x));
    }
  }
  for (const [x, z] of [
    [240, 248],
    [272, 260],
    [214, 262],
  ] as const) {
    world.fill({ from: [x, VILLAGE_LEVEL, z], to: [x + 8, VILLAGE_LEVEL + 2, z + 2] }, Material.sandbag);
    world.fill({ from: [x, VILLAGE_LEVEL, z], to: [x + 2, VILLAGE_LEVEL + 2, z + 5] }, Material.sandbag);
  }
}

/** A ring of sandbags on level ground, open on the side away from the village. */
function buildFlakPit(world: VoxelWorld, x: number, z: number, away: number): void {
  const [low, high] = [VILLAGE_LEVEL, VILLAGE_LEVEL + 2];
  world.fill({ from: [x - 5, low, z - 5], to: [x + 5, low + 8, z + 5] }, Material.air);
  world.fill({ from: [x - 5, low - 1, z - 5], to: [x + 5, low, z + 5] }, Material.soil);
  world.fill({ from: [x - 5, low, z - 5], to: [x + 5, high, z + 5] }, Material.sandbag);
  world.fill({ from: [x - 4, low, z - 4], to: [x + 4, high, z + 4] }, Material.air);
  const edge = x + away * 4.5;
  world.fill({ from: [edge - 0.5, low, z - 2], to: [edge + 0.5, high, z + 2] }, Material.air);
}

/** Hedges between the fields, with gaps to pass through. */
function growHedges(world: VoxelWorld): void {
  for (const line of [96, 152, 360, 416]) {
    for (let along = 40; along < WORLD_BLOCKS.x - 40; along += 1) {
      const isRoad = Math.abs(along - CENTRE) < 9;
      const isGap = along % 48 < 7;
      if (!(isRoad || isGap)) {
        growHedge(world, along, line);
        growHedge(world, line, along);
      }
    }
  }
}

function growHedge(world: VoxelWorld, x: number, z: number): void {
  const ground = villageGround(x, z);
  const height = 3 + (scatter(x, z) % 2);
  world.fill({ from: [x, ground, z], to: [x + 2, ground + height, z + 2] }, Material.foliage);
}

function growTrees(world: VoxelWorld): void {
  const spacing = 22;
  for (let z = spacing; z < WORLD_BLOCKS.z - spacing; z += spacing) {
    for (let x = spacing; x < WORLD_BLOCKS.x - spacing; x += spacing) {
      const treeX = x + (scatter(x, z) % 13);
      const treeZ = z + (scatter(z, x) % 13);
      const isInVillage = (treeX - CENTRE) ** 2 + (treeZ - CENTRE) ** 2 < (VILLAGE_RADIUS + 14) ** 2;
      const isOnRoad = Math.abs(treeX - CENTRE) < 12 || Math.abs(treeZ - CENTRE) < 12;
      if (!(isInVillage || isOnRoad)) {
        growTree(world, treeX, treeZ);
      }
    }
  }
}

function growTree(world: VoxelWorld, x: number, z: number): void {
  const ground = villageGround(x, z);
  const crown = ground + 7 + (scatter(x, z) % 4);
  world.fill({ from: [x - 3, crown, z - 3], to: [x + 5, crown + 4, z + 5] }, Material.foliage);
  world.fill({ from: [x - 4, crown + 1, z - 2], to: [x + 6, crown + 3, z + 4] }, Material.foliage);
  world.fill({ from: [x - 2, crown + 1, z - 4], to: [x + 4, crown + 3, z + 6] }, Material.foliage);
  world.fill({ from: [x - 1, crown + 4, z - 1], to: [x + 3, crown + 6, z + 3] }, Material.foliage);
  world.fill({ from: [x, ground, z], to: [x + 2, crown + 2, z + 2] }, Material.wood);
}
