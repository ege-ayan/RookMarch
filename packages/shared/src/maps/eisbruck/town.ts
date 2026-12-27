import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { hangLamp } from "../buildings.ts";
import { buildHouse, type HouseLook, State } from "../kit/house.ts";
import { buildChimney } from "../kit/industry.ts";
import { buildBarn, buildGreatChurch, buildWaterTower } from "../kit/landmarks.ts";
import { Front, type Lot, plotOf } from "../kit/plot.ts";
import { buildPlatform } from "../kit/winter.ts";
import { buildWorkshop } from "../kit/works.ts";
import { BLOCKS } from "../layout.ts";

type House = { lot: Lot; front: Front; look: HouseLook };
type Colours = Omit<HouseLook, "storeys" | "state">;

const { north, east, south, west } = Front;

/** Timber and plaster stand on the western bank, brick and stone on the eastern one. */
const TIMBER = { walls: Material.plaster, trim: Material.wood, roof: Material.slate } as const;
const LOGS = { walls: Material.wood, trim: Material.wood, roof: Material.slate } as const;
const PALE = { walls: Material.plaster, trim: Material.brick, roof: Material.roofTile } as const;
const BRICK = { walls: Material.brick, trim: Material.plaster, roof: Material.roofTile } as const;
const STONE = { walls: Material.stone, trim: Material.wood, roof: Material.slate } as const;
const OCHRE = { walls: Material.clay, trim: Material.stone, roof: Material.roofTile } as const;

function house(lot: Lot, front: Front, colours: Colours, storeys: 1 | 2, state: State = State.whole): House {
  return { lot, front, look: { ...colours, storeys, state } };
}

/** The eastern bank is the western one turned round, but for what its houses are made of. */
const HOUSES: readonly House[] = [
  // Between the back lane and the Kirchgasse, north of the main street.
  house([150, 119, 10, 12], west, TIMBER, 2),
  house([164, 118, 10, 11], east, TIMBER, 1),
  house([164, 133, 10, 12], east, PALE, 2),
  house([150, 135, 10, 11], west, LOGS, 1, State.holed),
  house([152, 149, 12, 10], south, TIMBER, 2),
  // South of it.
  house([151, 170, 12, 10], north, PALE, 2),
  house([164, 172, 10, 11], east, TIMBER, 1, State.ruined),
  house([164, 187, 10, 12], east, TIMBER, 2),
  // Around the market, and along the quay.
  house([208, 135, 10, 12], west, TIMBER, 2),
  house([185, 158, 11, 11], north, PALE, 2),
  house([198, 158, 8, 10], north, LOGS, 1),
  house([208, 158, 10, 12], east, TIMBER, 2, State.holed),
  house([184, 174, 10, 11], west, TIMBER, 1),
  house([208, 175, 10, 11], east, PALE, 2),
  house([185, 189, 12, 10], south, TIMBER, 2),
  house([204, 190, 11, 10], south, TIMBER, 1, State.ruined),

  house([352, 189, 10, 12], east, BRICK, 2),
  house([338, 191, 10, 11], west, OCHRE, 1),
  house([338, 175, 10, 12], west, STONE, 2),
  house([352, 174, 10, 11], east, LOGS, 1, State.holed),
  house([348, 161, 12, 10], north, BRICK, 2),
  house([349, 140, 12, 10], south, OCHRE, 2),
  house([338, 137, 10, 11], west, BRICK, 1, State.ruined),
  house([338, 121, 10, 12], west, BRICK, 2),
  house([294, 173, 10, 12], east, STONE, 2),
  house([316, 151, 11, 11], south, OCHRE, 2),
  house([306, 152, 8, 10], south, LOGS, 1),
  house([294, 150, 10, 12], west, BRICK, 2, State.holed),
  house([318, 135, 10, 11], east, STONE, 1),
  house([294, 134, 10, 11], west, BRICK, 2),
  house([315, 121, 12, 10], north, STONE, 2),
  house([297, 120, 11, 10], north, BRICK, 1, State.ruined),

  // The customs houses on the island.
  house([261, 135, 8, 10], west, STONE, 1),
  house([243, 175, 8, 10], east, STONE, 1),
  // In the forest: a hunting lodge, huts, and sheds for boats further down the river.
  house([306, 92, 12, 10], south, LOGS, 2),
  house([328, 100, 9, 9], west, LOGS, 1, State.ruined),
  house([176, 102, 9, 9], east, LOGS, 1, State.ruined),
  house([208, 201, 9, 9], east, LOGS, 1),
  house([295, 201, 9, 9], west, LOGS, 1),
  // The station.
  house([184, 248, 14, 10], north, BRICK, 2),
  house([200, 249, 10, 9], north, BRICK, 1),
];

const CHURCH: { nave: Lot; tower: readonly [x: number, z: number] } = { nave: [190, 121, 27, 12], tower: [184, 124] };
const BREWERY: Lot = [294, 187, 30, 13];
const BREWERY_CHIMNEY = [328.5, 194] as const;
const WATER_TOWER = [340, 251] as const;

export function buildTown(world: VoxelWorld): void {
  for (const { lot, front, look } of HOUSES) {
    const plot = plotOf(world, lot, front);
    buildHouse(plot, look);
    if (look.state !== State.ruined) {
      lightHouse(world, lot);
    }
  }
  const { nave, tower } = CHURCH;
  buildGreatChurch(world, plotOf(world, nave, north), { x: tower[0] * BLOCKS, z: tower[1] * BLOCKS });
  buildBarn(plotOf(world, [152, 184, 9, 14], east), { walls: Material.wood, roof: Material.slate });
  buildBarn(plotOf(world, [351, 122, 9, 14], west), { walls: Material.brick, roof: Material.roofTile });
  const door = { along: 27, width: 7, height: 7 };
  buildWorkshop(plotOf(world, BREWERY, north), {
    panels: Material.brick,
    front: [door, { ...door, along: 50 }],
    back: [door],
    ends: [{ ...door, along: 10 }],
  });
  buildChimney(world, BREWERY_CHIMNEY[0] * BLOCKS, BREWERY_CHIMNEY[1] * BLOCKS, 42);
  buildPlatform(plotOf(world, [172, 245, 42, 3], south));
  buildBarn(plotOf(world, [300, 247, 18, 11], north), { walls: Material.brick, roof: Material.slate });
  buildWaterTower(world, WATER_TOWER[0] * BLOCKS, WATER_TOWER[1] * BLOCKS);
}

/** Somebody has left the light on: a lamp under the ceiling, seen through the windows from far away. */
function lightHouse(world: VoxelWorld, [x, z, width, depth]: Lot): void {
  const [middleX, middleZ] = [Math.floor((x + width / 2) * BLOCKS), Math.floor((z + depth / 2) * BLOCKS)];
  hangLamp(world, [middleX, world.groundAt(middleX, middleZ) + 4, middleZ - 3]);
}
