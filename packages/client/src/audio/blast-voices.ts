import type { Voice } from "./shot-voices.ts";

/** What goes off sounds like all of these at once. */
export type BlastVoice = {
  hisses: readonly Voice[];
  tones: readonly Voice[];
  /** Up to this distance it is as loud as it gets, in metres. */
  loudMetres: number;
  /** Whoever is nearer hears little else for a while. */
  deafMetres: number;
};

/** The power of a shell, next to which everything else sounds smaller or larger. */
const SHELL_POWER = 6;
/** How many pieces are heard to come down after a blast of a shell. */
const PIECES = 6;

/** What a blast that breaks blocks with this power sounds like: a crack, a blow, a long rumble, and what comes down. */
export function blastVoice(power: number): BlastVoice {
  const size = Math.sqrt(power / SHELL_POWER);
  const low = 1 / size;
  const pieces = Array.from({ length: Math.round(PIECES * size) }, (_, index): Voice => {
    const delay = 0.55 + index * 0.17 + Math.random() * 0.15;
    return { from: 1500 + Math.random() * 1700, to: 420, seconds: 0.07, volume: 0.34, delay };
  });
  return {
    hisses: [
      { from: 11000, to: 1900, seconds: 0.07, volume: 1.7 },
      { from: 3200 * low, to: 60, seconds: 0.9 * size + 0.3, volume: 2.1 },
      { from: 520 * low, to: 45, seconds: 2.6 * size, volume: 1.5, delay: 0.06 },
      ...pieces,
    ],
    tones: [
      { from: 170 * low, to: 26, seconds: 0.42 * size + 0.1, volume: 2.2 },
      { from: 58 * low, to: 19, seconds: 1.4 * size, volume: 1.9, delay: 0.03 },
    ],
    loudMetres: 10 + power * 4,
    deafMetres: power * 1.1,
  };
}
