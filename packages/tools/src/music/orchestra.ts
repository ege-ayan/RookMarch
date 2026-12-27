import type { Seat } from "./score.ts";

/** Who sits where, as the audience sees it. The further back somebody sits, the more of the hall is heard. */
export const SEATS = {
  violins: { gain: 0.2, pan: -0.45, width: 0.3, hall: 0.4 },
  violas: { gain: 0.18, pan: 0.15, width: 0.35, hall: 0.4 },
  basses: { gain: 0.36, pan: 0.4, width: 0.2, hall: 0.28 },
  horns: { gain: 0.3, pan: -0.25, width: 0.22, hall: 0.5 },
  trumpets: { gain: 0.24, pan: 0.18, width: 0.15, hall: 0.42 },
  trombones: { gain: 0.26, pan: 0.38, width: 0.15, hall: 0.4 },
  tuba: { gain: 0.3, pan: 0.3, width: 0.05, hall: 0.3 },
  choir: { gain: 0.42, pan: 0, width: 0.7, hall: 0.6 },
  piccolo: { gain: 0.14, pan: -0.15, width: 0.1, hall: 0.4 },
  piano: { gain: 0.3, pan: -0.1, width: 0, hall: 0.35 },
  plucked: { gain: 0.2, pan: 0.35, width: 0, hall: 0.3 },
  bells: { gain: 0.24, pan: -0.5, width: 0, hall: 0.6 },
  timpani: { gain: 0.36, pan: -0.1, width: 0, hall: 0.35 },
  bigDrum: { gain: 0.5, pan: 0.05, width: 0, hall: 0.3 },
  snare: { gain: 0.34, pan: 0.12, width: 0, hall: 0.35 },
  cymbals: { gain: 0.2, pan: 0.25, width: 0, hall: 0.4 },
  anvil: { gain: 0.13, pan: 0.5, width: 0, hall: 0.55 },
  far: { gain: 0.8, pan: 0, width: 0.8, hall: 0.8 },
} as const satisfies Record<string, Seat>;

/** The pitches that the drums are tuned to. */
export const DRUMS = { big: 33, snare: 55, cymbal: 60, anvil: 86 } as const;
