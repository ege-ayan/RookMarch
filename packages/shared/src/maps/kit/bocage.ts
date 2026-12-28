import type { VoxelWorld } from "#/world/voxel-world.ts";

import type { FlatPlace } from "../game-map.ts";
import { scatter } from "../terrain.ts";
import { beside, Fence, fenceAlong, plantAt } from "./along.ts";
import type { Rect } from "./lines.ts";
import { ridge, type Shape } from "./sculpt.ts";
import type { SitePlan } from "./site-plan.ts";
import { type Grow, growOak, growThicket } from "./trees.ts";

/** Small fields between banks of earth that are older than anybody remembers, with hedges and trees on top. In metres. */

const GATE = 5;

/** The banks around a field, in pieces: every side is open somewhere. */
function banksOf([x, z, east, south]: Rect): (readonly [FlatPlace, FlatPlace])[] {
  const luck = scatter(x, z);
  const gateX = x + east * (0.25 + (luck % 50) / 100);
  const gateZ = z + south * (0.25 + ((luck >>> 8) % 50) / 100);
  const [right, bottom] = [x + east, z + south];
  return [
    [
      [x, z],
      [gateX - GATE / 2, z],
    ],
    [
      [gateX + GATE / 2, z],
      [right, z],
    ],
    [
      [x, z],
      [x, gateZ - GATE / 2],
    ],
    [
      [x, gateZ + GATE / 2],
      [x, bottom],
    ],
    [
      [right, z],
      [right, bottom - GATE * 2],
    ],
    [
      [x + GATE * 2, bottom],
      [right, bottom],
    ],
  ];
}

export function bankShapes(fields: readonly Rect[]): Shape[] {
  return fields.flatMap(banksOf).map((bank) => ridge(bank, { reach: 2.4, rise: 3, top: 0.7 }));
}

export function growBanks(world: VoxelWorld, plan: SitePlan, fields: readonly Rect[]): void {
  const sorts: readonly Grow[] = [growOak, growThicket, growThicket];
  for (const bank of fields.flatMap(banksOf)) {
    fenceAlong(world, bank, Fence.hedge);
    for (const [index, grow] of sorts.entries()) {
      plantAt(
        world,
        [...beside(bank, 13, 0)].map(([x, z]) => [x + index * 3, z + index * 3] as const),
        grow,
        plan,
      );
    }
    plan.takeWay(bank, 4);
  }
}
