import { BLOCK_METRES } from "#/world/dimensions.ts";
import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { type Cover, layGround } from "../groundwork.ts";
import { baseCoats, baseShapes } from "../kit/bases.ts";
import { lineOf } from "../kit/lines.ts";
import { field, painted, round, way } from "../kit/paint.ts";
import { bed, craters, mound, plain, sculpt, trench } from "../kit/sculpt.ts";
import { streetCoats, streetShapes, trackCoats } from "../kit/streets.ts";
import { rolling, scatter } from "../terrain.ts";
import {
  BASES,
  CITY_LEVEL,
  ICE_LEVEL,
  ICE_ROAD,
  KURGAN,
  RAVINE,
  ROADS,
  STREETS,
  TRACKS,
  TRENCHES,
  VOLGA,
  VOLGA_HALF,
} from "./plan.ts";

const steppe = (x: number, z: number): number => 41 + rolling(x, z, 60) * 7 + rolling(x + 500, z, 17) * 2;

export const ground = sculpt(steppe, [
  plain(CITY_LEVEL, [398, 60, 256, 520], 46),
  mound({ at: KURGAN, reach: 72, rise: 17, top: 8 }),
  ...craters({ within: [280, 60, 390, 520], count: 260, seed: 42, widest: 4.5 }),
  ...craters({ within: [318, 134, 74, 74], count: 34, seed: 19, widest: 5 }),
  bed(RAVINE, { half: 5, level: 37, bank: 0.55 }),
  bed(VOLGA, { half: VOLGA_HALF, level: ICE_LEVEL, bank: 0.3 }),
  ...streetShapes(STREETS, CITY_LEVEL),
  ...streetShapes(
    [
      {
        places: [
          [413, 40],
          [413, 604],
        ],
        width: 20,
      },
    ],
    CITY_LEVEL,
  ),
  ...streetShapes(ROADS.slice(0, 2), CITY_LEVEL),
  plain(CITY_LEVEL, [457, 283, 110, 74], 2),
  ...baseShapes(BASES),
  ...TRENCHES.map((places) => trench(places)),
]);

/** Snow that was cleared or trodden down, with what lies below it showing through in patches. */
function trodden(below: Material, other: Material, share: number): Cover {
  return (x, z) => {
    const patch = rolling(x + 40, z + 80, 9) * 0.8 + (scatter(x, z) % 100) * 0.002;
    if (patch > share) {
      return Material.snow;
    }
    return scatter(x >> 1, z >> 1) % 5 === 0 ? other : below;
  };
}

const wild: Cover = (x, z) => {
  const bare = rolling(x + 900, z + 100, 21) * 0.7 + rolling(x, z, 5) * 0.3;
  return bare > 0.72 ? Material.soil : Material.snow;
};
const street = trodden(Material.stone, Material.gravel, 0.6);
const pavement = trodden(Material.concrete, Material.gravel, 0.5);
const wheelTracks = trodden(Material.mud, Material.gravel, 0.56);
const yard = trodden(Material.gravel, Material.rubble, 0.52);
const ballast = trodden(Material.gravel, Material.gravel, 0.6);
const burnt = trodden(Material.ash, Material.soil, 0.66);
const ice: Cover = (x, z) =>
  rolling(x + 900, z >> 1, 13) * 0.8 + (scatter(x, z) % 100) * 0.001 > 0.47 ? Material.snow : Material.ice;

const cover = painted(wild, [
  field([400, 62, 262, 512], yard),
  round(KURGAN, 40, burnt),
  way(RAVINE, 9, trodden(Material.soil, Material.mud, 0.4)),
  way(VOLGA, VOLGA_HALF * 2, ice),
  ...streetCoats(ROADS, { road: wheelTracks, pavement: wheelTracks }),
  way(ICE_ROAD, 7, wheelTracks),
  ...baseCoats(BASES, { yard: wheelTracks, runway: trodden(Material.concrete, Material.gravel, 0.5) }),
  field([456, 282, 112, 76], street),
  field([580, 180, 52, 50], street),
  ...streetCoats(STREETS, { road: street, pavement }),
  ...TRACKS.flatMap((places) => trackCoats(places, ballast)),
]);

export function layLand(world: VoxelWorld): void {
  layGround(world, { surface: cover, below: Material.soil });
  freezeVolga(world);
}

/** As deep as any shell digs. */
function freezeVolga(world: VoxelWorld): void {
  const line = lineOf(VOLGA);
  for (let z = 0; z < 1280; z += 1) {
    for (let x = 1350; x < 1610; x += 1) {
      if (line.away((x + 0.5) * BLOCK_METRES, (z + 0.5) * BLOCK_METRES) < VOLGA_HALF - 1) {
        world.fill({ from: [x, ICE_LEVEL - 4, z], to: [x + 1, ICE_LEVEL - 1, z + 1] }, Material.ice);
      }
    }
  }
}
