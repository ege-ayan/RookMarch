import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { buildHouse, type HouseLook, State } from "../kit/house.ts";
import { buildBarn, buildGreatChurch, buildWaterTower, buildWindmill } from "../kit/landmarks.ts";
import { Front, Plot } from "../kit/plot.ts";
import { BLOCKS } from "./lie-of-the-land.ts";

/** In metres: the north-western corner, and how far it reaches east and south. */
type Lot = readonly [x: number, z: number, east: number, south: number];

type House = { lot: Lot; front: Front; look: HouseLook };

const { north, east, south, west } = Front;

/** Grey stone under slate stands in the west, brick and plaster under red tiles in the east. */
const GREY = { walls: Material.stone, trim: Material.plaster, roof: Material.slate } as const;
const PALE = { walls: Material.plaster, trim: Material.wood, roof: Material.slate } as const;
const RED = { walls: Material.brick, trim: Material.plaster, roof: Material.roofTile } as const;
const WARM = { walls: Material.plaster, trim: Material.brick, roof: Material.roofTile } as const;

type Colours = Omit<HouseLook, "storeys" | "state">;

function house(lot: Lot, front: Front, colours: Colours, storeys: 1 | 2, state: State = State.whole): House {
  return { lot, front, look: { ...colours, storeys, state } };
}

/** Its window over the square belongs to a machine gun. */
export const CAFE: Lot = [218, 130, 11, 13];
export const BAKERY: Lot = [283, 159, 11, 12];

const HOUSES: readonly House[] = [
  // Between the western lane and the Rue du Moulin.
  house([198, 105, 10, 12], east, GREY, 2),
  house([198, 119, 10, 9], east, PALE, 1, State.holed),
  house([184, 110, 9, 11], west, GREY, 1),
  house([184, 128, 9, 10], west, PALE, 2),
  house([197, 131, 11, 13], east, GREY, 2),
  house([185, 151, 12, 10], south, GREY, 2),
  house([200, 151, 8, 9], south, PALE, 1),
  house([184, 176, 11, 10], north, PALE, 2),
  house([197, 175, 11, 12], north, GREY, 1, State.ruined),
  // Between the Rue du Moulin and the square.
  house([218, 104, 10, 12], west, GREY, 2),
  house([218, 118, 9, 9], west, PALE, 1, State.ruined),
  house(CAFE, east, PALE, 2),
  house([218, 160, 11, 12], east, GREY, 2),
  house([218, 175, 10, 12], west, PALE, 1),
  // South of the square.
  house([231, 175, 9, 12], north, GREY, 2),
  house([242, 175, 9, 12], north, PALE, 2, State.holed),
  house([254, 175, 8, 11], north, WARM, 1, State.ruined),
  house([265, 175, 10, 12], north, RED, 2),
  // Between the square and the Rue de la Gare.
  house([284, 104, 10, 12], east, WARM, 2),
  house([284, 119, 10, 9], east, RED, 1, State.ruined),
  house([283, 132, 11, 14], west, RED, 2),
  house(BAKERY, west, WARM, 2),
  house([284, 175, 10, 11], east, RED, 1),
  // Between the Rue de la Gare and the eastern lane.
  house([304, 105, 10, 11], west, RED, 1),
  house([304, 119, 11, 12], west, WARM, 2),
  house([318, 107, 10, 10], east, RED, 2, State.holed),
  house([318, 121, 11, 10], south, WARM, 1),
  house([304, 145, 9, 10], north, WARM, 1),
  house([316, 145, 12, 10], north, RED, 2),
  house([304, 158, 10, 12], west, RED, 2),
  house([319, 160, 9, 10], east, WARM, 1),
  house([304, 174, 11, 12], west, WARM, 2),
  house([319, 175, 9, 11], east, RED, 1, State.ruined),
  // Farms at both ends, which hide where the teams start.
  house([150, 188, 12, 10], north, GREY, 2),
  house([350, 108, 12, 10], south, RED, 2),
  house([158, 118, 11, 9], south, PALE, 1),
  house([344, 180, 11, 9], north, WARM, 1),
];

const BARNS: readonly { lot: Lot; front: Front; walls: Material; roof: Material }[] = [
  { lot: [150, 170, 10, 14], front: east, walls: Material.stone, roof: Material.hay },
  { lot: [352, 122, 10, 14], front: west, walls: Material.wood, roof: Material.roofTile },
];

/** Its nave, and the north-western corner of its tower. */
const CHURCH: { nave: Lot; tower: readonly [x: number, z: number] } = {
  nave: [243, 112, 27, 12],
  tower: [237, 115],
};
const WINDMILL = [156, 212] as const;
const WATER_TOWER = [346, 158] as const;

export function buildVillage(world: VoxelWorld): void {
  for (const { lot, front, look } of HOUSES) {
    buildHouse(plotOf(world, lot, front), look);
  }
  for (const { lot, front, walls, roof } of BARNS) {
    buildBarn(plotOf(world, lot, front), { walls, roof });
  }
  const { nave, tower } = CHURCH;
  buildGreatChurch(world, plotOf(world, nave, north), { x: tower[0] * BLOCKS, z: tower[1] * BLOCKS });
  buildWindmill(world, WINDMILL[0] * BLOCKS, WINDMILL[1] * BLOCKS);
  buildWaterTower(world, WATER_TOWER[0] * BLOCKS, WATER_TOWER[1] * BLOCKS);
}

export function plotOf(world: VoxelWorld, [x, z, spanX, spanZ]: Lot, front: Front): Plot {
  const isTurned = front === east || front === west;
  const [width, depth] = isTurned ? [spanZ, spanX] : [spanX, spanZ];
  return new Plot(world, { x: x * BLOCKS, z: z * BLOCKS, width: width * BLOCKS, depth: depth * BLOCKS, front });
}
