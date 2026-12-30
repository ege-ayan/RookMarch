import type { Seat } from "./score.ts";

/** Who sits where, as the audience sees it. The further back somebody sits, the more of the hall is heard. */
export const SEATS = {
  guitarLeft: { gain: 0.42, pan: -0.88, width: 0, hall: 0.02, room: 0.08, isDucked: true },
  guitarRight: { gain: 0.42, pan: 0.88, width: 0, hall: 0.02, room: 0.08, isDucked: true },
  lead: { gain: 0.43, pan: 0.08, width: 0, hall: 0.16, room: 0.1, echo: { beats: 0.75, share: 0.3 } },
  bass: { gain: 0.5, pan: 0, width: 0, hall: 0, room: 0.03, isDucked: true },
  violins: { gain: 0.2, pan: -0.45, width: 0.3, hall: 0.4 },
  horns: { gain: 0.28, pan: -0.25, width: 0.22, hall: 0.5 },
  trumpets: { gain: 0.3, pan: 0.18, width: 0.15, hall: 0.42 },
  trombones: { gain: 0.26, pan: 0.38, width: 0.15, hall: 0.4 },
  tuba: { gain: 0.3, pan: 0.3, width: 0.05, hall: 0.3 },
  choir: { gain: 0.54, pan: 0, width: 0.7, hall: 0.6 },
  plucked: { gain: 0.3, pan: 0.35, width: 0, hall: 0.3 },
  diva: { gain: 0.62, pan: 0.05, width: 0, hall: 0.5, echo: { beats: 1.5, share: 0.25 } },
  telephone: { gain: 0.2, pan: 0.4, width: 0, hall: 0.3 },
  bells: { gain: 0.24, pan: -0.5, width: 0, hall: 0.6 },
  bigDrum: { gain: 0.5, pan: 0.05, width: 0, hall: 0.3 },
  anvil: { gain: 0.22, pan: 0.5, width: 0, hall: 0.55 },
  shouts: { gain: 0.95, pan: 0, width: 0.8, hall: 0.15, room: 0.4 },
  engine: { gain: 0.32, pan: 0, width: 0.6, hall: 0.02, room: 0.05, isDucked: true },
  air: { gain: 0.3, pan: 0, width: 0.8, hall: 0.2 },
  far: { gain: 0.8, pan: 0, width: 0.8, hall: 0.8 },
} as const satisfies Record<string, Seat>;

/** The pitches that the drums are tuned to. */
export const DRUMS = { big: 33, anvil: 86 } as const;
