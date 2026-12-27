import type { FlatPlace } from "../game-map.ts";
import { BLOCKS, padAt } from "../layout.ts";
import { levelled, type Pad, wayTo } from "../terrain.ts";

/** The level of the plain, in blocks. */
export const LEVEL = 42;

const PADS: readonly Pad[] = [
  padAt(LEVEL, [118, 50], [394, 264], 40),
  padAt(LEVEL, [56, 82], [140, 102], 24),
  padAt(LEVEL, [372, 82], [456, 102], 24),
  padAt(LEVEL, [66, 214], [130, 258], 24),
  padAt(LEVEL, [382, 214], [446, 258], 24),
  padAt(LEVEL, [12, 84], [44, 232], 24),
  padAt(LEVEL, [468, 84], [500, 232], 24),
];

/** The dry bed winds across the whole map. In metres. */
export const WADI: readonly FlatPlace[] = [
  [104, 152],
  [136, 148],
  [164, 156],
  [196, 152],
  [226, 160],
  [256, 157],
  [286, 160],
  [316, 152],
  [348, 156],
  [376, 148],
  [408, 152],
];
/** From its middle to the foot of its banks, and how deep it is, in metres and in blocks. */
export const WADI_REACH = 5;
const WADI_DEPTH = 7;

/** Where its banks are so gentle over so many metres that tanks cross, and that people walk up. In metres. */
const FORDS = { at: [180, 332], reach: 5, bank: 17 } as const;
const PATHS = { at: [142, 212, 244, 268, 300, 370], reach: 2, bank: 5 } as const;
const STEEP = 1.2;

/** Ridges from north to south: where their crest is, and from where to where it goes, in metres. */
const DUNES: readonly { x: number; from: number; to: number }[] = [
  { x: 168, from: 206, to: 252 },
  { x: 216, from: 218, to: 258 },
  { x: 296, from: 218, to: 258 },
  { x: 344, from: 206, to: 252 },
];
/** They rise so slowly that tanks climb them, up to a flat crest. */
const DUNE = { height: 6, crest: 2.5, slope: 16 } as const;

export function ground(blockX: number, blockZ: number): number {
  const [x, z] = [blockX / BLOCKS, blockZ / BLOCKS];
  const level = levelled(PADS, blockX, blockZ);
  return isInFight(x, z) ? Math.floor(level + dunesAt(x, z)) - wadiAt(x, z) : Math.floor(level);
}

function isInFight(x: number, z: number): boolean {
  return x > 100 && x < 412 && z > 48 && z < 280;
}

function wadiAt(x: number, z: number): number {
  let away = Number.POSITIVE_INFINITY;
  for (const [index, to] of WADI.entries()) {
    const from = WADI[index - 1];
    away = from === undefined ? away : Math.min(away, wayTo([from, to], x, z));
  }
  const bank = bankAt(x);
  // It begins and ends where the hills do.
  const share = Math.min(1, Math.max(0, (x - 106) / 14), Math.max(0, (406 - x) / 14));
  return Math.round(WADI_DEPTH * share * Math.min(1, Math.max(0, (WADI_REACH + bank - away) / bank)));
}

function bankAt(x: number): number {
  for (const { at, reach, bank } of [FORDS, PATHS]) {
    if (at.some((place) => Math.abs(place - x) < reach)) {
      return bank;
    }
  }
  return STEEP;
}

function dunesAt(x: number, z: number): number {
  let height = 0;
  for (const { x: crest, from, to } of DUNES) {
    const aside = Math.max(0, Math.abs(x - crest) - DUNE.crest);
    const beyond = Math.max(0, from - z, z - to);
    height = Math.max(height, DUNE.height * (1 - Math.hypot(aside, beyond) / DUNE.slope));
  }
  return height;
}
