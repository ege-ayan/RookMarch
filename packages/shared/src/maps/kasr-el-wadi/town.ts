import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { type AdobeLook, buildAdobe, buildWatchtower, coverSouk, layPlanks, raiseTownWall } from "../kit/desert.ts";
import { Front, type Lot, plotOf } from "../kit/plot.ts";
import { inBlocks } from "../layout.ts";

const { north, east, south } = Front;

/** The middle of the town, in metres from the west. Its eastern half is its western one in a mirror. */
const MIDDLE = 256;
/** Within its walls, in metres. */
export const TOWN = { from: [206, 64], to: [306, 128] } as const;

type House = { lot: Lot; front: Front; storeys: AdobeLook["storeys"]; awning: boolean };

/** Those of the western half, in metres. */
const HOUSES: readonly House[] = [
  // North of the road, with a lane behind them along the wall.
  { lot: [210, 74, 12, 11], front: south, storeys: 2, awning: false },
  { lot: [225, 74, 12, 11], front: south, storeys: 1, awning: true },
  { lot: [241, 68, 12, 10], front: south, storeys: 2, awning: true },
  // Between the road and the souk.
  { lot: [210, 99, 12, 10], front: north, storeys: 1, awning: true },
  { lot: [225, 99, 11, 10], front: north, storeys: 2, awning: false },
  // South of the souk.
  { lot: [210, 116, 12, 9], front: north, storeys: 1, awning: false },
  { lot: [225, 116, 11, 9], front: north, storeys: 2, awning: false },
  { lot: [239, 111, 11, 12], front: east, storeys: 1, awning: false },
];

/** From roof to roof, in metres, by the number of storeys below. */
const PLANKS: readonly (readonly [from: readonly [number, number], to: readonly [number, number], storeys: number])[] =
  [
    [[214, 109], [215.5, 116], 1],
    [[229, 109], [230.5, 116], 2],
  ];

export function buildTown(world: VoxelWorld): void {
  const { from, to } = TOWN;
  const [low, high] = [inBlocks(from), inBlocks(to)];
  const gates = [[172, 196]] as const;
  const breaches = [
    [456, 466],
    [558, 568],
  ] as const;
  raiseTownWall(world, low, [low[0] + 2, high[1]], gates);
  raiseTownWall(world, [high[0] - 2, low[1]], high, gates);
  raiseTownWall(world, low, [high[0], low[1] + 2], breaches);
  raiseTownWall(world, [low[0], high[1] - 2], high, [
    [500, 524],
    [434, 442],
    [582, 590],
  ]);
  for (const { lot, front, ...look } of HOUSES) {
    // White in the west, ochre in the east, to tell where one is.
    buildAdobe(plotOf(world, lot, front), { ...look, walls: Material.plaster });
    const [x, z, spanX, spanZ] = lot;
    const mirrored: Lot = [MIDDLE * 2 - x - spanX, z, spanX, spanZ];
    buildAdobe(plotOf(world, mirrored, mirrorOf(front)), { ...look, walls: Material.clay });
  }
  for (const [start, end, storeys] of PLANKS) {
    layPlanks(world, inBlocks(start), inBlocks(end), storeys);
    layPlanks(world, inBlocks([MIDDLE * 2 - end[0], start[1]]), inBlocks([MIDDLE * 2 - start[0], end[1]]), storeys);
  }
  coverSouk(world, inBlocks([216.5, 109]), inBlocks([228, 116]));
  coverSouk(world, inBlocks([284, 109]), inBlocks([295.5, 116]));
  buildWatchtower(world, 419, 112, Material.plaster);
  buildWatchtower(world, 1024 - 419 - 14, 112, Material.clay);
}

function mirrorOf(front: Front): Front {
  return front === Front.east ? Front.west : front;
}
