import { WORLD_BLOCKS } from "#/world/dimensions.ts";
import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import type { FlatPlace } from "../game-map.ts";
import { layGround, paveWay } from "../groundwork.ts";
import { BLOCKS, inBlocks } from "../layout.ts";
import { growPine } from "../plants.ts";
import { rolling, scatter, woodland } from "../terrain.ts";
import { CELLAR, CELLARS, CORNER, FORECOURT, GROUND, HOUSE, isIn, STOREY } from "./plan.ts";

/** Level ground around the house, in metres, and over how many the mountain begins. */
const TERRACE = { margin: 8, blend: 46 } as const;
const MOUNTAIN = { up: 58, down: 12, reach: 150, rough: 26 } as const;
const [LOWEST, HIGHEST] = [36, WORLD_BLOCKS.y - 14];
/** To the last bend that anybody has driven tonight. */
const ROAD: readonly FlatPlace[] = [
  [32, 60],
  [32, 78],
  [52, 96],
  [40, 124],
  [70, 150],
];

/** Only under the cellars the ground is lower, so that whatever looks for a floor there begins at theirs. */
export function ground(x: number, z: number): number {
  const [east, south] = [x / BLOCKS - CORNER.x, z / BLOCKS - CORNER.z];
  if (east >= 0 && east < HOUSE.width && south >= 0 && south < HOUSE.depth) {
    return Object.values(CELLARS).some((room) => isIn(room, east, south)) ? CELLAR.level : GROUND.level;
  }
  const { margin, blend } = TERRACE;
  const away = Math.hypot(
    Math.max(-margin - east, 0, east - HOUSE.width - margin),
    Math.max(-margin - south, 0, south - FORECOURT.to[1] - margin),
  );
  if (away === 0) {
    return GROUND.level;
  }
  const share = Math.min(1, away / blend);
  const height = GROUND.level + mountainAt(x, z, south) * share * share * (3 - 2 * share);
  return Math.floor(Math.min(HIGHEST, Math.max(LOWEST, height)));
}

/** Steep behind the house, and falling into the valley before it. */
function mountainAt(x: number, z: number, south: number): number {
  const { up, down, reach, rough } = MOUNTAIN;
  const share = Math.max(-1, Math.min(1, (HOUSE.depth - south) / reach));
  return share * (share > 0 ? up : down) + (rolling(x, z, 60) - 0.3) * rough + rolling(x + 700, z, 17) * 6;
}

export function layLand(world: VoxelWorld): void {
  layGround(world, {
    surface: (x, z) => {
      const eastwards = world.groundAt(x + 2, z) - world.groundAt(x - 2, z);
      const southwards = world.groundAt(x, z + 2) - world.groundAt(x, z - 2);
      const isHouse = Math.max(Math.abs(eastwards), Math.abs(southwards)) >= STOREY;
      return !isHouse && Math.max(Math.abs(eastwards), Math.abs(southwards)) > 4 ? Material.stone : Material.snow;
    },
    below: Material.stone,
  });
  paveWay(world, ROAD.map(inWorld).map(inBlocks), 10, (x, z) => {
    return scatter(x >> 1, z >> 1) % 5 === 0 ? Material.gravel : Material.snow;
  });
}

/** Firs up to the walls, but none that would lead over the snowbanks. */
export function growWoods(world: VoxelWorld): void {
  const spacing = 10;
  for (let z = spacing; z < WORLD_BLOCKS.z - spacing; z += spacing) {
    for (let x = spacing; x < WORLD_BLOCKS.x - spacing; x += spacing) {
      const [treeX, treeZ] = [x + (scatter(x, z) % 7), z + (scatter(z, x) % 7)];
      const [east, south] = [treeX / BLOCKS - CORNER.x, treeZ / BLOCKS - CORNER.z];
      const away = Math.max(-east, east - HOUSE.width, -south, south - FORECOURT.to[1] - 3);
      const isOnRoad = south > FORECOURT.to[1] && Math.abs(east - 45) < 24;
      if (away > 5 && woodland(treeX, treeZ) > 0.36 && !isOnRoad) {
        growPine(world, treeX, treeZ);
      }
    }
  }
}

function inWorld([east, south]: FlatPlace): FlatPlace {
  return [CORNER.x + east, CORNER.z + south];
}

/** All that snow falls on, in blocks. */
export const SNOWED: readonly [from: FlatPlace, to: FlatPlace] = [
  inBlocks(inWorld([-6, -6])),
  inBlocks(inWorld([HOUSE.width + 6, FORECOURT.to[1] + 6])),
];
