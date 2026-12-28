import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import type { FlatPlace } from "../game-map.ts";
import { type Cover, layGround } from "../groundwork.ts";
import { baseCoats, baseShapes } from "../kit/bases.ts";
import { type Coat, field, painted, patches, round, rows, way } from "../kit/paint.ts";
import { bed, craters, embankment, mound, plain, roadbed, sculpt, trench } from "../kit/sculpt.ts";
import { streetCoats, streetShapes, trackCoats } from "../kit/streets.ts";
import { rolling, scatter } from "../terrain.ts";
import {
  BASES,
  CANAL,
  HEADLANDS,
  LANES,
  LEVEL,
  MOLES,
  PIAZZA,
  QUAY,
  ROADS,
  SEA,
  SEA_LEVEL,
  SQUARE,
  STREETS,
  SUMMIT,
  THEATRE,
  TRACKS,
  TRENCHES,
  VINEYARDS,
} from "./plan.ts";

/** Limestone that rises to the north, full of hollows into which the rain has washed all the soil. */
const karst = (x: number, z: number): number => {
  const inland = Math.min(1, Math.max(0, (230 - z) / 230));
  return 43 + inland * 30 + rolling(x, z, 70) * (3 + inland * 12) + rolling(x + 200, z, 24) * 2;
};

const flat = (places: readonly (readonly [number, number, number])[]): readonly FlatPlace[] =>
  places.map(([x, z]) => [x, z]);

export const ground = sculpt(karst, [
  plain(LEVEL, [290, 262, 446, 232], 44),
  plain(SUMMIT, [550, 164, 90, 54], 42),
  ...(
    [
      [300, 60],
      [420, 40],
      [610, 30],
      [760, 90],
      [880, 40],
      [180, 100],
      [90, 40],
    ] as const
  ).map((at) => mound({ at, reach: 26, rise: -9, top: 4 })),
  ...craters({ within: [330, 170, 370, 300], count: 70, seed: 131, widest: 4 }),
  ...craters({ within: [180, 60, 660, 200], count: 60, seed: 132, widest: 4.4 }),
  plain(LEVEL + 2, [THEATRE[0] - 19, THEATRE[1] - 19, 38, 22], 7),
  ...ROADS.map(({ places, width }) => roadbed(places, width / 2)),
  ...streetShapes(STREETS, LEVEL),
  ...TRACKS.map((places) =>
    roadbed(
      places.map(([x, z]) => [x, z, LEVEL]),
      3,
    ),
  ),
  bed(SEA.places, { half: SEA.half, level: SEA_LEVEL, bank: 0.7 }),
  bed(QUAY.places, { half: QUAY.half, level: SEA_LEVEL, bank: 8 }),
  bed(CANAL, { half: 6, level: SEA_LEVEL, bank: 8 }),
  ...HEADLANDS.map(([x, z]) => mound({ at: [x, z], reach: 44, rise: 10, top: 24 })),
  ...MOLES.map(({ places, half }) => embankment(places, { half, level: LEVEL, bank: 8 })),
  ...baseShapes(BASES),
  ...TRENCHES.map((places) => trench(places)),
]);

const heath: Cover = (x, z) => {
  const bare = rolling(x + 60, z + 11, 26) * 0.65 + rolling(x, z, 6) * 0.35;
  if (bare > 0.66) {
    return scatter(x >> 1, z >> 1) % 9 === 0 ? Material.whitewash : Material.stone;
  }
  return bare > 0.62 && scatter(x, z) % 2 === 0 ? Material.gravel : Material.grass;
};
const slabs: Cover = (x, z) =>
  Math.floor(x / 6) % 5 === 0 || Math.floor(z / 6) % 5 === 0 ? Material.whitewash : Material.stone;
const cobbles = patches(2, Material.stone, Material.stone, Material.stone, Material.gravel, Material.stone);
const pavement = patches(3, Material.whitewash, Material.concrete, Material.concrete, Material.concrete);
const asphalt = patches(4, Material.asphalt, Material.asphalt, Material.asphalt, Material.gravel);
const dust = patches(3, Material.gravel, Material.gravel, Material.soil);
const quay = patches(3, Material.concrete, Material.stone, Material.concrete, Material.gravel);
const beach = patches(3, Material.gravel, Material.sand, Material.gravel, Material.stone);
const yard = patches(3, Material.gravel, Material.soil, Material.grass);

const cover = painted(heath, [
  field([376, 262, 318, 214], yard),
  field([296, 402, 140, 90], quay),
  field([690, 384, 100, 108], quay),
  ...VINEYARDS.map((rect): Coat => field(rect, rows("east", 3, Material.soil, Material.grass))),
  way(SEA.places, SEA.half * 2 + 26, beach),
  way(QUAY.places, QUAY.half * 2 + 12, quay),
  ...HEADLANDS.map((at) => round(at, 40, heath)),
  way(SEA.places, SEA.half * 2, () => Material.water),
  way(QUAY.places, QUAY.half * 2, () => Material.water),
  ...HEADLANDS.map((at) => round(at, 37, heath)),
  ...MOLES.map(({ places, half }) => way(places, half * 2 + 0.5, quay)),
  ...LANES.map((places) => way(places, 5, dust)),
  ...ROADS.map(({ places, width }) => way(flat(places), width, dust)),
  ...TRACKS.flatMap((places) => trackCoats(places, () => Material.gravel)),
  ...baseCoats(BASES, { yard: dust, runway: asphalt }),
  field(SQUARE, slabs),
  field(PIAZZA, slabs),
  ...streetCoats(STREETS, { road: cobbles, pavement }),
  way(CANAL, 12.5, () => Material.water),
]);

export function layLand(world: VoxelWorld): void {
  layGround(world, { surface: cover, below: Material.stone });
}
