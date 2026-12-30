import { TICKS_PER_SECOND } from "../rules.ts";

/** How much harder somebody hits at each step of a streak of kills. */
const FORCES = [1, 1.4, 1.8, 2.3, 3] as const;
/** How many kills lead to each step. */
const KILLS = [0, 4, 10, 18, 28] as const;
export const MOST_HEAT = FORCES.length - 1;

/** Whoever kills nobody for so long falls back by one step. */
export const HEAT_TICKS = TICKS_PER_SECOND * 5;

export function heatForce(heat: number): number {
  return FORCES[Math.min(heat, MOST_HEAT)] ?? 1;
}

export function heatAfter(kills: number): number {
  return KILLS.findLastIndex((least) => kills >= least);
}

/** The fewest kills that are worth a step. */
export function killsFor(heat: number): number {
  return KILLS[Math.min(heat, MOST_HEAT)] ?? 0;
}
