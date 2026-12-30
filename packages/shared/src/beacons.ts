import type { Position } from "./movement/collision.ts";
import { TICKS_PER_SECOND } from "./rules.ts";

/** A place that somebody has pointed out to their team. Everybody has one at a time. */
export type Beacon = { playerId: number; place: Position };

/** For so long everybody sees it. */
export const BEACON_TICKS = TICKS_PER_SECOND * 14;
