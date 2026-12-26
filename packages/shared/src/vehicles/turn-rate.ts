/** Metres per second. */
const SLOW = 35;
const FAST = 65;
/** Radians per second. */
const RATES = { slow: 1.15, fast: 0.8 } as const;

/** How quickly an aircraft turns at a speed, in radians per second: the slower, the tighter. */
export function turnRate(speed: number): number {
  const share = Math.min(1, Math.max(0, (speed - SLOW) / (FAST - SLOW)));
  return RATES.slow + (RATES.fast - RATES.slow) * share;
}
