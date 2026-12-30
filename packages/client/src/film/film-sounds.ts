import type { Chord } from "../audio/night-voices.ts";

/** What is heard in the film and nowhere else. */
export const FilmSound = {
  wind: {
    hisses: [
      { from: 240, to: 620, seconds: 5.5, volume: 0.5 },
      { from: 700, to: 180, seconds: 6, volume: 0.35, delay: 1.6 },
    ],
    tones: [],
  },
  chips: {
    hisses: [0, 0.05, 0.11, 0.16].map((delay) => ({ from: 5200, to: 2600, seconds: 0.03, volume: 0.3, delay })),
    tones: [0, 0.06, 0.12].map((delay, index) => ({
      from: 1900 + index * 260,
      to: 1700,
      seconds: 0.04,
      volume: 0.09,
      delay,
    })),
  },
  fist: {
    hisses: [{ from: 900, to: 120, seconds: 0.12, volume: 0.6 }],
    tones: [{ from: 130, to: 48, seconds: 0.16, volume: 0.7 }],
  },
  medals: {
    hisses: [],
    tones: [2100, 2790, 3350, 2480, 3900, 3010].map((pitch, index) => {
      return { from: pitch, to: pitch * 0.99, seconds: 0.3, volume: 0.045, delay: index * 0.045 };
    }),
  },
  tap: {
    hisses: [{ from: 3000, to: 900, seconds: 0.04, volume: 0.35 }],
    tones: [{ from: 620, to: 420, seconds: 0.05, volume: 0.25 }],
  },
  bleat: {
    hisses: [],
    tones: Array.from({ length: 9 }, (_, index) => {
      return { from: 640 - index * 8, to: 560 - index * 8, seconds: 0.07, volume: 0.05, delay: index * 0.06 };
    }),
  },
  plop: {
    hisses: [{ from: 2600, to: 900, seconds: 0.09, volume: 0.12, delay: 0.03 }],
    tones: [
      { from: 380, to: 1250, seconds: 0.09, volume: 0.3 },
      { from: 520, to: 1500, seconds: 0.06, volume: 0.14, delay: 0.09 },
    ],
  },
  clink: {
    hisses: [],
    tones: [2640, 3960, 5210].map((pitch, index) => ({
      from: pitch,
      to: pitch,
      seconds: 0.9 - index * 0.2,
      volume: 0.09,
    })),
  },
  /** A receiver that is lifted, or put down. */
  hook: {
    hisses: [{ from: 3200, to: 900, seconds: 0.05, volume: 0.4 }],
    tones: [
      { from: 1450, to: 1430, seconds: 0.25, volume: 0.09, delay: 0.02 },
      { from: 420, to: 300, seconds: 0.05, volume: 0.2 },
    ],
  },
  /** Something that has been asleep in the wires for a long time. */
  purr: {
    hisses: [{ from: 300, to: 900, seconds: 2.6, volume: 0.16 }],
    tones: [
      { from: 48, to: 51, seconds: 3.4, volume: 0.6 },
      { from: 96, to: 103, seconds: 3.4, volume: 0.26 },
      { from: 144.5, to: 153, seconds: 3.2, volume: 0.16 },
    ],
  },
  /** A needle that is taken off a record by somebody in a hurry. */
  scratch: {
    hisses: [
      { from: 700, to: 6500, seconds: 0.16, volume: 0.6 },
      { from: 5200, to: 500, seconds: 0.22, volume: 0.5, delay: 0.14 },
    ],
    tones: [
      { from: 300, to: 1900, seconds: 0.15, volume: 0.24 },
      { from: 1600, to: 160, seconds: 0.2, volume: 0.24, delay: 0.14 },
    ],
  },
  hinges: {
    hisses: [{ from: 1200, to: 600, seconds: 1.6, volume: 0.06 }],
    tones: [
      { from: 210, to: 470, seconds: 1.3, volume: 0.1 },
      { from: 423, to: 930, seconds: 1.3, volume: 0.05, delay: 0.04 },
      { from: 480, to: 260, seconds: 0.6, volume: 0.08, delay: 1.25 },
    ],
  },
  snow: {
    hisses: [
      { from: 3400, to: 1200, seconds: 0.09, volume: 0.16 },
      { from: 1500, to: 500, seconds: 0.12, volume: 0.16, delay: 0.05 },
    ],
    tones: [],
  },
  fire: {
    hisses: [
      { from: 420, to: 380, seconds: 5.4, volume: 0.12 },
      ...[0.3, 0.9, 1.1, 1.9, 2.7, 2.8, 3.6, 4.4].map((delay) => ({
        from: 6500,
        to: 2500,
        seconds: 0.025,
        volume: 0.22,
        delay,
      })),
    ],
    tones: [],
  },
  /** A telephone that is rung once, and near. */
  ring: {
    hisses: [],
    tones: Array.from({ length: 28 }, (_, beat) => {
      const pitch = beat % 2 === 0 ? 1180 : 1490;
      return { from: pitch, to: pitch * 0.99, seconds: 0.12, volume: 0.13, delay: beat * 0.045 };
    }),
  },
} as const satisfies Record<string, Chord>;
