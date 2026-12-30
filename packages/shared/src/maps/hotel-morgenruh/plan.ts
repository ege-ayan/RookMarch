import type { VoxelWorld } from "#/world/voxel-world.ts";

import type { FlatPlace } from "../game-map.ts";
import { Grounds, type Origin } from "../kit/grounds.ts";

/**
 * The hotel as it would be drawn on paper: metres from its north-western corner, and heights in blocks above the floor
 * of a storey. Everything lies on whole metres, as the dead count in squares of that size.
 */

export const CORNER = { x: 224, z: 134 } as const;
/** The house without its forecourt. */
export const HOUSE = { width: 64, depth: 46 } as const;
/** Snow in front of the house, as far as the banks that a plough has left. */
export const FORECOURT = { from: [6, 46], to: [58, 64] } as const;
/** From one floor to the next, and how much of that is ceiling, in blocks. */
export const STOREY = 10;
export const SLAB = 3;
const LEVEL = 44;

export const CELLAR: Origin = { ...CORNER, level: LEVEL - STOREY };
export const GROUND: Origin = { ...CORNER, level: LEVEL };
export const UPPER: Origin = { ...CORNER, level: LEVEL + STOREY };

/** The same house, with heights counted from each of its floors. */
export type Hotel = { cellar: Grounds; ground: Grounds; upper: Grounds };

export function hotelIn(world: VoxelWorld): Hotel {
  return { cellar: new Grounds(world, CELLAR), ground: new Grounds(world, GROUND), upper: new Grounds(world, UPPER) };
}

/** What lies between the walls of a room: its north-western and its south-eastern corner. */
export type Room = { from: FlatPlace; to: FlatPlace };

export const CELLARS = {
  boilers: { from: [23, 26], to: [41, 42] },
  office: { from: [22, 2], to: [42, 20] },
  morgue: { from: [2, 2], to: [20, 12] },
  wine: { from: [44, 8], to: [62, 22] },
  /** From the boilers to the office. */
  passage: { from: [30, 20], to: [34, 26] },
  morgueArch: { from: [20, 5], to: [22, 9] },
  wineArch: { from: [42, 12], to: [44, 16] },
} as const satisfies Record<string, Room>;

export const HALLS = {
  lobby: { from: [22, 24], to: [42, 44] },
  ballroom: { from: [2, 14], to: [20, 44] },
  luggage: { from: [2, 2], to: [20, 12] },
  winterGarden: { from: [22, 2], to: [42, 22] },
  kitchen: { from: [44, 2], to: [62, 22] },
  cardRoom: { from: [44, 24], to: [62, 32] },
  bar: { from: [44, 33], to: [62, 44] },
} as const satisfies Record<string, Room>;

export const UPSTAIRS = {
  linen: { from: [2, 2], to: [20, 12] },
  corridor: { from: [44, 2], to: [47, 44] },
  room41: { from: [48, 2], to: [62, 7] },
  landing: { from: [48, 8], to: [62, 21] },
  room43: { from: [48, 22], to: [62, 29] },
  room44: { from: [48, 30], to: [62, 37] },
  room45: { from: [48, 38], to: [62, 44] },
} as const satisfies Record<string, Room>;

export function isIn({ from, to }: Room, east: number, south: number): boolean {
  return east >= from[0] && east < to[0] && south >= from[1] && south < to[1];
}
