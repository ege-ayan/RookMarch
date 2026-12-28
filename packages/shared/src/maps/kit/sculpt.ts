import { BLOCK_METRES } from "#/world/dimensions.ts";
import type { GroundHeight } from "#/world/voxel-world.ts";

import type { FlatPlace } from "../game-map.ts";
import { scatter } from "../terrain.ts";
import { finder, lineOf, type Nearby, outside, type Rect } from "./lines.ts";

/** Changes how many blocks of ground lie at a place, which is given in metres. */
type Change = { at: (height: number, x: number, z: number) => number };
export type Shape = Nearby<Change>;

/** Ground is never lower than this: below it every map is core, and craters need room above that. */
const LOWEST = 36;
const HIGHEST = 100;
/** How many blocks a bank rises at most before it meets the land. */
const HIGHEST_BANK = 48;

/** The land with every shape cut into it or heaped onto it, one after the other. `base` is asked in metres. */
export function sculpt(base: (x: number, z: number) => number, shapes: readonly Shape[]): GroundHeight {
  const shapesAt = finder(shapes);
  return (blockX, blockZ) => {
    const [x, z] = [(blockX + 0.5) * BLOCK_METRES, (blockZ + 0.5) * BLOCK_METRES];
    let height = base(x, z);
    for (const shape of shapesAt(x, z)) {
      height = shape.at(height, x, z);
    }
    return Math.round(Math.min(HIGHEST, Math.max(LOWEST, height)));
  };
}

function eased(share: number): number {
  const within = Math.min(1, Math.max(0, share));
  return within * within * (3 - 2 * within);
}

/** Level ground, which runs into the land around it over so many metres. */
export function plain(level: number, rect: Rect, blend: number): Shape {
  return {
    isNear: (x, z, metres) => outside(rect, x, z) < blend + metres,
    at: (height, x, z) => height + (level - height) * eased(1 - outside(rect, x, z) / blend),
  };
}

export type Mound = { at: FlatPlace; reach: number; rise: number /** Level on top, in metres. */; top?: number };

/** A hill, or a hollow where it rises by less than nothing. */
export function mound({ at: [middleX, middleZ], reach, rise, top = 0 }: Mound): Shape {
  const away = (x: number, z: number): number => Math.hypot(x - middleX, z - middleZ);
  return {
    isNear: (x, z, metres) => away(x, z) < reach + metres,
    at: (height, x, z) => height + rise * eased(1 - (away(x, z) - top) / (reach - top)),
  };
}

/** A long hill along a line. */
export function ridge(places: readonly FlatPlace[], { reach, rise, top = 0 }: Omit<Mound, "at">): Shape {
  const line = lineOf(places);
  return {
    isNear: (x, z, metres) => line.isNear(x, z, reach + metres),
    at: (height, x, z) => height + rise * eased(1 - (line.away(x, z) - top) / (reach - top)),
  };
}

export type Bed = {
  /** From its middle to the foot of its banks. */
  half: number;
  level: number;
  /** Blocks that the banks rise in a metre. */
  bank: number;
};

/** A river, a wadi or a cutting: down to its level, whatever lay there before. */
export function bed(places: readonly FlatPlace[], { half, level, bank }: Bed): Shape {
  const line = lineOf(places);
  const reach = half + HIGHEST_BANK / bank;
  return {
    isNear: (x, z, metres) => line.isNear(x, z, reach + metres),
    at: (height, x, z) => Math.min(height, level + Math.max(0, line.away(x, z) - half) * bank),
  };
}

/** A road or a railway on a bank of earth: up to its level, and it bridges what is lower. */
export function embankment(places: readonly FlatPlace[], { half, level, bank }: Bed): Shape {
  const line = lineOf(places);
  const reach = half + HIGHEST_BANK / bank;
  return {
    isNear: (x, z, metres) => line.isNear(x, z, reach + metres),
    at: (height, x, z) => Math.max(height, level - Math.max(0, line.away(x, z) - half) * bank),
  };
}

/** A road that runs level across, however the land lies, from one height to the next. */
export function roadbed(places: readonly (readonly [x: number, z: number, level: number])[], half: number): Shape {
  const line = lineOf(places.map(([x, z]) => [x, z]));
  const blend = 14;
  return {
    isNear: (x, z, metres) => line.isNear(x, z, half + blend + metres),
    at: (height, x, z) => {
      const { away, along } = line.nearest(x, z);
      const [before, after] = [places[Math.floor(along)], places[Math.ceil(along)]];
      const from = before?.[2] ?? height;
      const level = from + ((after?.[2] ?? from) - from) * (along % 1);
      return height + (level - height) * eased(1 - (away - half) / blend);
    },
  };
}

/** From the middle of a trench to its walls. */
const TRENCH_HALF = 1.1;
/** Its ends rise to the ground over so many metres, so that nobody is caught in it. */
const RAMP = 4;

/** A trench as deep as a man's chest. It is left at its ends, or with a jump. */
export function trench(places: readonly FlatPlace[], depth = 3): Shape {
  const line = lineOf(places);
  const ends = [places[0], places.at(-1)];
  return {
    isNear: (x, z, metres) => line.isNear(x, z, TRENCH_HALF + metres),
    at: (height, x, z) => {
      if (line.away(x, z) > TRENCH_HALF) {
        return height;
      }
      const toEnd = Math.min(...ends.map((end) => (end === undefined ? RAMP : Math.hypot(x - end[0], z - end[1]))));
      return Math.round(height) - Math.min(depth, Math.ceil((toEnd / RAMP) * depth));
    },
  };
}

export type Shelling = { within: Rect; count: number; seed: number /** In metres. */; widest?: number };

/** Craters all over a piece of ground. None is deeper than a man's waist. */
export function craters({ within: [x, z, east, south], count, seed, widest = 4 }: Shelling): Shape[] {
  return Array.from({ length: count }, (_, index) => {
    const chance = (use: number): number => (scatter(seed * 97 + index, use) % 1000) / 1000;
    const reach = 1.8 + chance(3) * (widest - 1.8);
    const depth = Math.min(3, reach * 0.9);
    return hollow([x + chance(1) * east, z + chance(2) * south], reach, depth);
  });
}

function hollow([middleX, middleZ]: FlatPlace, reach: number, depth: number): Shape {
  const away = (x: number, z: number): number => Math.hypot(x - middleX, z - middleZ);
  return {
    isNear: (x, z, metres) => away(x, z) < reach * 1.4 + metres,
    at: (height, x, z) => {
      const share = away(x, z) / reach;
      // What was thrown out lies around it as a low rim.
      const rim = share > 0.95 && share < 1.35 && reach > 3 ? 1 : 0;
      return Math.round(height) + rim - Math.round(depth * Math.max(0, 1 - share ** 2));
    },
  };
}
