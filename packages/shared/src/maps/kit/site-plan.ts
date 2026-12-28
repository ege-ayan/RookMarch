import { WORLD_METRES } from "#/world/dimensions.ts";

import type { FlatPlace } from "../game-map.ts";
import { scatter } from "../terrain.ts";
import { type Line, lineOf, outside, type Rect } from "./lines.ts";

/** Which ground is spoken for, a square metre at a time, so that no tree grows in a street or a house. */
export class SitePlan {
  readonly #isTaken = new Uint8Array(WORLD_METRES.x * WORLD_METRES.z);

  /** Keeps a piece of ground free, and so many metres around it. */
  take([x, z, east, south]: Rect, margin = 0): void {
    this.#mark([x - margin, z - margin, east + margin * 2, south + margin * 2], () => true);
  }

  takeWay(places: readonly FlatPlace[], width: number): void {
    const line = lineOf(places);
    const [xs, zs] = [places.map(([x]) => x), places.map(([, z]) => z)];
    const [west, north] = [Math.min(...xs) - width / 2, Math.min(...zs) - width / 2];
    const rect = [west, north, Math.max(...xs) + width / 2 - west, Math.max(...zs) + width / 2 - north] as const;
    this.#mark(rect, (x, z) => isWithin(line, x, z, width / 2));
  }

  takeAround([x, z]: FlatPlace, reach: number): void {
    this.#mark([x - reach, z - reach, reach * 2, reach * 2], (atX, atZ) => Math.hypot(atX - x, atZ - z) <= reach);
  }

  /** Whether a place and what lies so many metres around it is still free. */
  isFree(x: number, z: number, reach = 0): boolean {
    const [fromX, toX, fromZ, toZ] = [x - reach, x + reach, z - reach, z + reach].map(Math.floor);
    for (let atZ = fromZ ?? 0; atZ <= (toZ ?? 0); atZ += 1) {
      for (let atX = fromX ?? 0; atX <= (toX ?? 0); atX += 1) {
        const isInside = atX >= 0 && atZ >= 0 && atX < WORLD_METRES.x && atZ < WORLD_METRES.z;
        if (!isInside || this.#isTaken[atX + atZ * WORLD_METRES.x] === 1) {
          return false;
        }
      }
    }
    return true;
  }

  /** Whether nothing stands on a whole piece of ground. */
  isClear([x, z, east, south]: Rect): boolean {
    for (let atZ = z; atZ < z + south; atZ += 1) {
      for (let atX = x; atX < x + east; atX += 1) {
        if (!this.isFree(atX, atZ)) {
          return false;
        }
      }
    }
    return true;
  }

  #mark([x, z, east, south]: Rect, covers: (x: number, z: number) => boolean): void {
    const [endX, endZ] = [Math.min(WORLD_METRES.x, x + east), Math.min(WORLD_METRES.z, z + south)];
    for (let atZ = Math.max(0, Math.floor(z)); atZ < endZ; atZ += 1) {
      for (let atX = Math.max(0, Math.floor(x)); atX < endX; atX += 1) {
        if (covers(atX + 0.5, atZ + 0.5)) {
          this.#isTaken[atX + atZ * WORLD_METRES.x] = 1;
        }
      }
    }
  }
}

function isWithin(line: Line, x: number, z: number, metres: number): boolean {
  return line.away(x, z) <= metres;
}

export type Strewn = {
  within: Rect;
  /** About how many metres lie between two of them. */
  spacing: number;
  seed: number;
  /** How many of a hundred places are used, which may differ from place to place. */
  share?: (x: number, z: number) => number;
};

/** Places all over a piece of ground, in metres, that look as if nobody had put them there. */
export function* strewn({ within, spacing, seed, share }: Strewn): Generator<[x: number, z: number, luck: number]> {
  const [startX, startZ, east, south] = within;
  for (let row = 0; row * spacing < south; row += 1) {
    for (let column = 0; column * spacing < east; column += 1) {
      const luck = scatter(column * 7 + seed, row * 13 + seed * 3);
      const x = startX + (column + ((luck & 0xff) / 256) * 0.86) * spacing;
      const z = startZ + (row + (((luck >>> 8) & 0xff) / 256) * 0.86) * spacing;
      const isUsed = share === undefined || (luck >>> 16) % 100 < share(x, z);
      if (isUsed && outside(within, x, z) === 0) {
        yield [x, z, luck >>> 4];
      }
    }
  }
}
