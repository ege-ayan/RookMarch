import { BLOCKS } from "../layout.ts";
import { rolling } from "../terrain.ts";
import { CORNER, LAND, ORIGIN } from "./island.ts";

/** Everything here is in metres from the corner of the island but for heights, which are in blocks. */

/** It is low tide: the quays stand so high over a sea that one can wade through. More than anybody gets up without help. */
export const TIDE = 6;
/** The only way up from the sea. */
export const SLIPWAY = { west: 46, east: 54, top: 68, bottom: 80 } as const;
/** The rock that the lighthouse stands on, whose ladder hangs where the dead find it: over a whole square metre. */
export const ROCK = { middle: [84.5, 19.5], top: 6, foot: 12, height: 6 } as const;

/** The coast of the mainland, far in the south, and where the open sea ends to be flat. */
const COAST = { from: 230, over: 120, height: 34 } as const;
const REEFS = { from: 24, share: 0.76, height: 26 } as const;

export function isLand(east: number, south: number): boolean {
  return east >= LAND.west && east < LAND.east && south >= LAND.north && south < LAND.south;
}

/** How far below the quays the slipway is there, null beside it. */
function slipwayAt(east: number, south: number): number | null {
  const { west, east: end, top, bottom } = SLIPWAY;
  const isOn = east >= west && east < end && south >= top && south < bottom;
  return isOn ? Math.ceil(((south - top + 0.5) / (bottom - top)) * TIDE) : null;
}

function rockAt(east: number, south: number): number {
  const { middle, top, foot, height } = ROCK;
  const away = Math.hypot(east - middle[0], south - middle[1]);
  return Math.round(height * Math.min(1, Math.max(0, (foot - away) / (foot - top))));
}

/** What stands out of the sea around the island: a few reefs, and the coast that nobody comes from any more. */
function outAtSea(x: number, z: number, east: number, south: number): number {
  const away = Math.max(LAND.west - east, east - LAND.east, LAND.north - south, south - LAND.south);
  const reef = away < REEFS.from ? 0 : Math.max(0, rolling(x, z, 38) - REEFS.share) * REEFS.height;
  const inland = Math.min(1, Math.max(0, (south - COAST.from) / COAST.over));
  return Math.floor(reef + inland * (COAST.height * (0.4 + rolling(x, z, 80))));
}

export function ground(x: number, z: number): number {
  const [east, south] = [x / BLOCKS - CORNER.x, z / BLOCKS - CORNER.z];
  const slip = slipwayAt(east, south);
  if (slip !== null) {
    return ORIGIN.level - slip;
  }
  return isLand(east, south) ? ORIGIN.level + rockAt(east, south) : ORIGIN.level - TIDE + outAtSea(x, z, east, south);
}
