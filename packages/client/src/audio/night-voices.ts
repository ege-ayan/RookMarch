import type { Voice } from "./shot-voices.ts";

/** Several sounds that belong together. */
export type Chord = { hisses: readonly Voice[]; tones: readonly Voice[] };

const beats = (count: number, every: number, voice: Voice): Voice[] =>
  Array.from({ length: count }, (_, index) => ({ ...voice, delay: index * every }));

/** What the night has to say besides its cries. */
export const NightSound = {
  /** A drum that drives them on. */
  drumRoll: "drumRoll",
  breath: "breath",
  quake: "quake",
  zap: "zap",
  mend: "mend",
  burrow: "burrow",
  bell: "bell",
  /** An alarm clock on the ground. */
  ringing: "ringing",
  /** Something for everybody lies on the ground, and is picked up. */
  gift: "gift",
  boon: "boon",
  engineOn: "engineOn",
  engineOff: "engineOff",
  powerOn: "powerOn",
  saw: "saw",
  flames: "flames",
  organ: "organ",
  /** One of the great ones has come. */
  herald: "herald",
  /** And is no more. */
  triumph: "triumph",
  hour: "hour",
  shatter: "shatter",
} as const;
export type NightSound = (typeof NightSound)[keyof typeof NightSound];

const chime = (pitches: readonly number[], every: number, seconds: number, volume: number): Voice[] =>
  pitches.flatMap((pitch, index): Voice[] => [
    { from: pitch, to: pitch * 0.995, seconds, volume, delay: index * every },
    { from: pitch * 2, to: pitch * 1.99, seconds: seconds * 0.6, volume: volume * 0.35, delay: index * every },
  ]);

export const NIGHT_SOUNDS: Readonly<Record<NightSound, Chord>> = {
  [NightSound.drumRoll]: {
    hisses: beats(8, 0.13, { from: 1900, to: 500, seconds: 0.08, volume: 0.35 }),
    tones: beats(8, 0.13, { from: 150, to: 70, seconds: 0.14, volume: 0.7 }),
  },
  [NightSound.breath]: {
    hisses: [
      { from: 300, to: 900, seconds: 0.6, volume: 0.4 },
      { from: 1500, to: 500, seconds: 1.9, volume: 1.1, delay: 0.62 },
      { from: 400, to: 200, seconds: 1.9, volume: 0.9, delay: 0.62 },
    ],
    tones: [{ from: 70, to: 44, seconds: 1.9, volume: 0.6, delay: 0.62 }],
  },
  [NightSound.quake]: {
    hisses: [
      { from: 900, to: 60, seconds: 1.1, volume: 1.2 },
      { from: 2600, to: 300, seconds: 0.3, volume: 0.6 },
    ],
    tones: [
      { from: 70, to: 22, seconds: 0.9, volume: 1.4 },
      { from: 46, to: 28, seconds: 1.4, volume: 0.8 },
    ],
  },
  [NightSound.zap]: {
    hisses: [
      { from: 8200, to: 2400, seconds: 0.2, volume: 0.5 },
      { from: 6000, to: 1800, seconds: 0.14, volume: 0.35, delay: 0.09 },
    ],
    tones: [{ from: 1200, to: 90, seconds: 0.2, volume: 0.25 }],
  },
  [NightSound.mend]: { hisses: [], tones: chime([440, 466, 440, 392], 0.16, 0.5, 0.2) },
  [NightSound.burrow]: {
    hisses: beats(6, 0.12, { from: 600, to: 120, seconds: 0.2, volume: 0.6 }),
    tones: [{ from: 60, to: 34, seconds: 0.9, volume: 0.7 }],
  },
  [NightSound.bell]: {
    hisses: [{ from: 2400, to: 500, seconds: 0.05, volume: 0.3 }],
    tones: [
      { from: 98, to: 97, seconds: 3.4, volume: 0.6 },
      { from: 196, to: 195, seconds: 2.8, volume: 0.6 },
      { from: 233, to: 232, seconds: 2.2, volume: 0.35 },
      { from: 392, to: 390, seconds: 1.6, volume: 0.3 },
    ],
  },
  [NightSound.ringing]: {
    hisses: [],
    tones: beats(24, 0.055, { from: 2350, to: 2300, seconds: 0.05, volume: 0.35 }),
  },
  [NightSound.gift]: { hisses: [], tones: chime([784, 988, 1175], 0.09, 0.4, 0.16) },
  [NightSound.boon]: { hisses: [], tones: chime([523, 659, 784, 1047, 1319], 0.07, 0.7, 0.2) },
  [NightSound.engineOn]: {
    hisses: beats(4, 0.16, { from: 900, to: 200, seconds: 0.12, volume: 0.5 }),
    tones: [{ from: 60, to: 180, seconds: 0.8, volume: 0.5 }],
  },
  [NightSound.engineOff]: {
    hisses: [{ from: 800, to: 120, seconds: 0.7, volume: 0.4 }],
    tones: [{ from: 170, to: 44, seconds: 1, volume: 0.45 }],
  },
  [NightSound.powerOn]: {
    hisses: [
      { from: 7000, to: 1600, seconds: 0.3, volume: 0.5 },
      { from: 500, to: 900, seconds: 2, volume: 0.4, delay: 0.3 },
    ],
    tones: [
      { from: 30, to: 100, seconds: 1.6, volume: 0.9 },
      { from: 100, to: 100.5, seconds: 2.4, volume: 0.4, delay: 1.4 },
      ...chime([392, 523, 784], 0.2, 0.9, 0.16),
    ],
  },
  [NightSound.saw]: {
    hisses: [{ from: 5200, to: 4200, seconds: 0.9, volume: 0.4 }],
    tones: [
      { from: 410, to: 440, seconds: 0.9, volume: 0.2 },
      { from: 618, to: 655, seconds: 0.9, volume: 0.1 },
    ],
  },
  [NightSound.flames]: {
    hisses: [
      { from: 700, to: 420, seconds: 1, volume: 0.6 },
      { from: 260, to: 180, seconds: 1, volume: 0.5 },
    ],
    tones: [],
  },
  // A polka, played by somebody who hurries.
  [NightSound.organ]: {
    hisses: [],
    tones: [392, 494, 587, 494, 392, 494, 587, 659, 587, 494, 440, 523, 659, 523, 440, 523, 659, 698, 659, 523].flatMap(
      (pitch, index): Voice[] => [
        { from: pitch, to: pitch, seconds: 0.24, volume: 0.32, delay: index * 0.2 },
        { from: pitch / 2, to: pitch / 2, seconds: 0.2, volume: 0.26, delay: index * 0.2 },
        { from: pitch * 1.5, to: pitch * 1.5, seconds: 0.2, volume: 0.12, delay: index * 0.2 },
      ],
    ),
  },
  [NightSound.herald]: {
    hisses: [{ from: 400, to: 90, seconds: 2.6, volume: 0.5 }],
    tones: [
      ...[98, 98, 98, 77.8].flatMap((pitch, index): Voice[] =>
        [1, 1.5, 2, 3].map((height) => ({
          ...{ from: pitch * height, to: pitch * height * 0.99, volume: 0.5 / height },
          ...{ seconds: index === 3 ? 1.8 : 0.3, delay: index * 0.34 },
        })),
      ),
      { from: 49, to: 36, seconds: 2.6, volume: 0.8 },
    ],
  },
  [NightSound.triumph]: {
    hisses: beats(6, 0.1, { from: 2600, to: 700, seconds: 0.1, volume: 0.2 }),
    tones: [
      ...chime([392, 523, 659, 784, 659, 784, 1047], 0.17, 0.8, 0.22),
      { from: 196, to: 196, seconds: 1.6, volume: 0.3 },
      { from: 262, to: 262, seconds: 1.6, volume: 0.25, delay: 0.7 },
    ],
  },
  [NightSound.hour]: { hisses: [], tones: chime([330, 262, 294, 196], 0.55, 2.2, 0.26) },
  [NightSound.shatter]: {
    hisses: [
      { from: 9000, to: 3000, seconds: 0.25, volume: 0.7 },
      { from: 7000, to: 2400, seconds: 0.5, volume: 0.4, delay: 0.08 },
    ],
    tones: [2637, 3322, 2217, 3951].map((pitch, index) => {
      return { from: pitch, to: pitch * 0.98, seconds: 0.3, volume: 0.1, delay: index * 0.05 };
    }),
  },
};
