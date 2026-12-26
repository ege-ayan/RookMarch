import type { Position } from "../movement/collision.ts";
import { TICKS_PER_SECOND } from "../rules.ts";

/** How far smoke spreads around the middle of its cloud, and how long it hangs there. */
export const SMOKE = { metres: 4.5, ticks: TICKS_PER_SECOND * 14 } as const;

/** The middle of the cloud from a grenade that lies there. */
export function cloudOver([x, y, z]: Position): Position {
  return [x, y + SMOKE.metres / 3, z];
}
