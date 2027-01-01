import { GOAL, PITCH } from "#/football/pitch.ts";
import { BLOCK_METRES } from "#/world/dimensions.ts";
import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { BLOCKS } from "../layout.ts";
import { scatter } from "../terrain.ts";

/** Everything here is the same at both ends and on both sides, so that it is a fair game. */

/** The height of the grass, in blocks. */
export const GRASS = PITCH.floor * BLOCKS;
/** Below the grass nothing breaks, so a shell leaves a scar that every tank climbs out of. */
const BEDROCK = 32;

/** What stands around the grass, in metres from it: a wall that nothing breaks, a way on top of it, and the terraces. */
const WALL = { metres: 1, blocks: 3 } as const;
const TERRACES = { from: 3, to: 15, blocksPerMetre: 1 } as const;
const REAR = { metres: 1, blocks: 4 } as const;
/** As far as the stadium reaches from the grass. */
export const STADIUM_METRES = TERRACES.to + REAR.metres;

/** Steps lead up through the terraces every so many metres. */
const AISLE = { every: 16, width: 1.5 } as const;
/** The boards on the wall are so wide, in metres, and the ends have colours of their own. */
const BOARD_METRES = 6;
const BOARDS = { west: Material.copper, east: Material.carpet } as const;

const LINES = { inset: 1, circle: 8, box: { depth: 11, halfWidth: 14 }, half: 0.3 } as const;
/** Where most tanks turn, in metres around the spot and before the goals. */
const WORN = { spot: 3.4, mouth: 6.5 } as const;

const TOWER = { blocks: 40, along: 34, aside: 48, lamps: [6, 3] } as const;

/** A place as seen from the middle of the pitch, in metres: how far along it, and how far aside. */
type Spot = { along: number; aside: number };

function spotOf(x: number, z: number): Spot {
  const [middleX, middleZ] = PITCH.middle;
  return { along: (x + 0.5) * BLOCK_METRES - middleX, aside: (z + 0.5) * BLOCK_METRES - middleZ };
}

/** How far a place is from the grass, in metres. Less than nothing on it, or in a goal. */
function beyondGrass({ along, aside }: Spot): number {
  const [x, z] = [Math.abs(along), Math.abs(aside)];
  const { halfLength, halfWidth, corner } = PITCH;
  const field = Math.max(x - halfLength, z - halfWidth, (x + z - (halfLength + halfWidth - corner)) * Math.SQRT1_2);
  const goal = Math.max(x - halfLength - GOAL.depth, z - GOAL.halfWidth);
  return Math.min(field, goal);
}

/** What the ground is covered with, where the stadium has any say in it. Null elsewhere. */
export function coverAt(x: number, z: number): Material | null {
  const spot = spotOf(x, z);
  const away = beyondGrass(spot);
  if (away >= STADIUM_METRES + 3) {
    return null;
  }
  return away >= 0 ? Material.gravel : turfAt(spot, x, z);
}

function turfAt(spot: Spot, x: number, z: number): Material {
  const [along, aside] = [Math.abs(spot.along), Math.abs(spot.aside)];
  const ragged = (scatter(x, z) % 100) / 100;
  if (isOnLine(along, aside) && ragged > 0.06) {
    return Material.whitewash;
  }
  const fromSpot = Math.hypot(along, aside) / WORN.spot;
  const fromMouth = Math.hypot(along - PITCH.halfLength, aside * 0.8) / WORN.mouth;
  return Math.min(fromSpot, fromMouth) + ragged * 0.5 < 1 ? Material.mud : Material.grass;
}

function isOnLine(along: number, aside: number): boolean {
  const { inset, circle, box, half } = LINES;
  const [end, edge] = [PITCH.halfLength, PITCH.halfWidth - inset];
  const isOn = (value: number, line: number): boolean => Math.abs(value - line) < half;
  const isInField = along < end && aside < edge;
  const isOutline =
    (isOn(aside, edge) && along < end - PITCH.corner) || (isOn(along, end) && aside < edge - PITCH.corner);
  const isBox =
    (isOn(along, end - box.depth) && aside < box.halfWidth + half) ||
    (isOn(aside, box.halfWidth) && along > end - box.depth);
  return isOutline || (isInField && (isOn(along, 0) || isBox || isOn(Math.hypot(along, aside), circle)));
}

/** Raises everything around the pitch, and lays rock under it. */
export function raiseStadium(world: VoxelWorld): void {
  const reach = {
    x: PITCH.halfLength + GOAL.depth + STADIUM_METRES + 1,
    z: PITCH.halfWidth + STADIUM_METRES + 1,
  };
  const [middleX, middleZ] = PITCH.middle;
  for (let z = (middleZ - reach.z) * BLOCKS; z < (middleZ + reach.z) * BLOCKS; z += 1) {
    for (let x = (middleX - reach.x) * BLOCKS; x < (middleX + reach.x) * BLOCKS; x += 1) {
      raiseColumn(world, x, z);
    }
  }
  for (const end of [-1, 1] as const) {
    setGoal(world, end);
    for (const side of [-1, 1] as const) {
      raiseTower(world, end, side);
    }
  }
}

function raiseColumn(world: VoxelWorld, x: number, z: number): void {
  const spot = spotOf(x, z);
  const away = beyondGrass(spot);
  const column = (from: number, to: number, material: Material): void => {
    world.fill({ from: [x, from, z], to: [x + 1, to, z + 1] }, material);
  };
  if (away < TERRACES.to) {
    column(BEDROCK, GRASS - 1, Material.core);
  }
  if (away < 0 || away >= STADIUM_METRES) {
    return;
  }
  const wall = GRASS + WALL.blocks;
  if (away < WALL.metres) {
    column(GRASS - 1, wall, Material.core);
    column(wall, wall + 1, boardAt(spot));
  } else if (away < TERRACES.from) {
    column(GRASS - 1, wall, Material.concrete);
  } else if (away < TERRACES.to) {
    const row = Math.floor((away - TERRACES.from) * TERRACES.blocksPerMetre);
    const top = wall + row + 1;
    column(GRASS - 1, top, Material.concrete);
    const isSeat = (away - TERRACES.from) % 1 < BLOCK_METRES;
    if (isSeat && !isAisle(spot)) {
      column(top, top + 1, Material.wood);
    }
  } else {
    const top = wall + (TERRACES.to - TERRACES.from) * TERRACES.blocksPerMetre + REAR.blocks;
    column(GRASS - 1, top, Material.brick);
    column(top, top + 1, Material.concrete);
  }
}

/** Everybody can tell by the colour of the boards which end they look at. */
function boardAt({ along, aside }: Spot): Material {
  const isSideways = Math.abs(along) > PITCH.halfLength - 1;
  const place = Math.abs(isSideways ? aside : along);
  if (place % BOARD_METRES < BLOCK_METRES) {
    return Material.whitewash;
  }
  return along < 0 ? BOARDS.west : BOARDS.east;
}

function isAisle({ along, aside }: Spot): boolean {
  const isSideways = Math.abs(along) > PITCH.halfLength;
  return (Math.abs(isSideways ? aside : along) + AISLE.width / 2) % AISLE.every < AISLE.width;
}

/** Two posts, a bar, and what is left of a net. */
function setGoal(world: VoxelWorld, end: -1 | 1): void {
  const [middleX, middleZ] = PITCH.middle;
  const line = (middleX + end * PITCH.halfLength) * BLOCKS - (end < 0 ? 1 : 0);
  const half = GOAL.halfWidth * BLOCKS;
  const [from, to] = [middleZ * BLOCKS - half, middleZ * BLOCKS + half];
  const bar = GRASS + GOAL.height * BLOCKS;
  for (const post of [from - 1, to]) {
    world.fill({ from: [line, GRASS, post], to: [line + 1, bar + 1, post + 1] }, Material.metal);
  }
  world.fill({ from: [line, bar, from - 1], to: [line + 1, bar + 1, to + 1] }, Material.metal);
  const back = line + end * GOAL.depth * BLOCKS;
  for (let z = from; z < to; z += 1) {
    for (let x = Math.min(line, back); x <= Math.max(line, back); x += 1) {
      const isCord = (x - line) % 4 === 0 || (z - from) % 5 === 2;
      if (x !== line && isCord) {
        world.fill({ from: [x, bar, z], to: [x + 1, bar + 1, z + 1] }, Material.canvas);
      }
    }
    if ((z - from) % 5 === 2) {
      world.fill({ from: [back, GRASS + WALL.blocks, z], to: [back + 1, bar, z + 1] }, Material.canvas);
    }
  }
}

/** Lights the pitch at night from behind the terraces. */
function raiseTower(world: VoxelWorld, end: -1 | 1, side: -1 | 1): void {
  const [middleX, middleZ] = PITCH.middle;
  const [x, z] = [(middleX + end * TOWER.along) * BLOCKS, (middleZ + side * TOWER.aside) * BLOCKS];
  const low = world.groundAt(x, z);
  const top = GRASS + TOWER.blocks;
  for (const [legX, legZ] of [
    [-2, -2],
    [1, -2],
    [-2, 1],
    [1, 1],
  ] as const) {
    world.fill({ from: [x + legX, low, z + legZ], to: [x + legX + 1, top, z + legZ + 1] }, Material.metal);
  }
  for (let level = low + 5; level < top; level += 7) {
    world.fill({ from: [x - 2, level, z - 2], to: [x + 2, level + 1, z + 2] }, Material.rust);
  }
  const [half, height] = TOWER.lamps;
  world.fill({ from: [x - half, top, z - 2], to: [x + half, top + height + 1, z + 2] }, Material.metal);
  const front = side < 0 ? z + 1 : z - 2;
  world.fill({ from: [x - half, top, front], to: [x + half, top + height, front + 1] }, Material.lamp);
}
