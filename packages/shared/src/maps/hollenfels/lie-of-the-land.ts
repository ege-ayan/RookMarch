import { WORLD_BLOCKS } from "#/world/dimensions.ts";

import { BLOCKS } from "../layout.ts";
import { rolling } from "../terrain.ts";
import { CORNER, EDGES, GATE_WARD, RISE, SIDE } from "./castle.ts";

/** Everything here is in metres from the corner of the castle but for heights, which are in blocks. */

/** Beyond the walls the dead have so much room to come from. */
export const MARGIN = 14;

/** Frozen, in front of the southern wall. A causeway leads over it to the gate. */
export const MOAT = { from: 98.5, to: 104.5, depth: 3 } as const;
export const CAUSEWAY = { from: 44, to: 52 } as const;

/** Where the ground rises slowly to the terrace above, so that it can be walked up. They lead to the gates. */
const RAMPS = [
  [13, 19],
  [76, 82],
] as const;

/** Over so many metres the terraces give way to the mountain. */
const BLEND = 60;
/** How much higher it is behind the castle than before it, and how rough it is. */
const MOUNTAIN = { up: 62, down: 14, reach: 170, rough: 24 } as const;
const [LOWEST, HIGHEST] = [33, WORLD_BLOCKS.y - 20];

function isRamp(east: number): boolean {
  const isInside = east >= 0 && east < SIDE;
  return !isInside || RAMPS.some(([from, to]) => east >= from && east < to);
}

/** How far above the gate a terrace lies there. */
function riseAt(east: number, south: number): number {
  const slope = (edge: number): number => {
    const beyond = south - edge;
    if (beyond < 0) {
      return RISE;
    }
    return isRamp(east) ? Math.max(0, RISE - Math.floor(beyond)) : 0;
  };
  return slope(EDGES.upper) + slope(EDGES.middle);
}

/** Steep behind the castle, and falling into the valley before it. */
function mountainAt(x: number, z: number, south: number): number {
  const { up, down, reach, rough } = MOUNTAIN;
  const share = Math.max(-1, Math.min(1, (SIDE / 2 - south) / reach));
  return share * (share > 0 ? up : down) + (rolling(x, z, 64) - 0.35) * rough + rolling(x + 900, z, 19) * 5;
}

export function moatAt(east: number, south: number): number {
  const isOnCauseway = east >= CAUSEWAY.from && east < CAUSEWAY.to;
  const isBeside = east >= -MARGIN && east < SIDE + MARGIN;
  return isBeside && !isOnCauseway && south >= MOAT.from && south < MOAT.to ? MOAT.depth : 0;
}

export function ground(x: number, z: number): number {
  const [east, south] = [x / BLOCKS - CORNER.x, z / BLOCKS - CORNER.z];
  const away = Math.hypot(
    Math.max(-MARGIN - east, 0, east - SIDE - MARGIN),
    Math.max(-MARGIN - south, 0, south - SIDE - MARGIN),
  );
  // Only by the castle the terraces run straight.
  const bend = away === 0 ? 0 : (rolling(x, 500, 80) - 0.5) * away;
  const level = GATE_WARD.level + riseAt(east, south + bend) - moatAt(east, south);
  if (away === 0) {
    return level;
  }
  const share = Math.min(1, away / BLEND);
  const height = level + mountainAt(x, z, south) * share * share * (3 - 2 * share);
  return Math.floor(Math.min(HIGHEST, Math.max(LOWEST, height)));
}
