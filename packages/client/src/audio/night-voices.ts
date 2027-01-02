import type { Voice } from "./shot-voices.ts";

/** Several sounds that belong together. */
type Chord = { hisses: readonly Voice[]; tones: readonly Voice[] };

const beats = (count: number, every: number, voice: Voice): Voice[] =>
  Array.from({ length: count }, (_, index) => ({ ...voice, delay: index * every }));

/** What a last stand has to say besides the cries of the dead. */
export const NightSound = {
  /** One of them digs its way out. */
  burrow: "burrow",
  bell: "bell",
  /** Something has been set up, or taken. */
  mend: "mend",
  polish: "polish",
  /** Supplies come down, and are picked up. */
  gift: "gift",
  boon: "boon",
  /** A position is left, held or lost. */
  act: "act",
  triumph: "triumph",
  herald: "herald",
  /** A cock crows, and birds wake up. */
  cockcrow: "cockcrow",
} as const;
export type NightSound = (typeof NightSound)[keyof typeof NightSound];

const chime = (pitches: readonly number[], every: number, seconds: number, volume: number): Voice[] =>
  pitches.flatMap((pitch, index): Voice[] => [
    { from: pitch, to: pitch * 0.995, seconds, volume, delay: index * every },
    { from: pitch * 2, to: pitch * 1.99, seconds: seconds * 0.6, volume: volume * 0.35, delay: index * every },
  ]);

export const NIGHT_SOUNDS: Readonly<Record<NightSound, Chord>> = {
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
  [NightSound.mend]: { hisses: [], tones: chime([440, 466, 440, 392], 0.16, 0.5, 0.2) },
  [NightSound.polish]: {
    hisses: [
      ...beats(4, 0.42, { from: 3400, to: 6200, seconds: 0.36, volume: 0.35 }),
      { from: 7000, to: 1500, seconds: 0.5, volume: 0.5, delay: 1.7 },
    ],
    tones: chime([523, 784, 1047, 1568], 0.09, 1.2, 0.18).map((voice) => ({
      ...voice,
      delay: 1.7 + (voice.delay ?? 0),
    })),
  },
  [NightSound.gift]: { hisses: [], tones: chime([784, 988, 1175], 0.09, 0.4, 0.16) },
  [NightSound.boon]: { hisses: [], tones: chime([523, 659, 784, 1047, 1319], 0.07, 0.7, 0.2) },
  [NightSound.act]: { hisses: [], tones: chime([330, 262, 294, 196], 0.55, 2.2, 0.26) },
  [NightSound.triumph]: {
    hisses: beats(6, 0.1, { from: 2600, to: 700, seconds: 0.1, volume: 0.2 }),
    tones: [
      ...chime([392, 523, 659, 784, 659, 784, 1047], 0.17, 0.8, 0.22),
      { from: 196, to: 196, seconds: 1.6, volume: 0.3 },
      { from: 262, to: 262, seconds: 1.6, volume: 0.25, delay: 0.7 },
    ],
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
  [NightSound.cockcrow]: {
    hisses: [],
    tones: [
      ...[
        [520, 700, 0.18, 0],
        [700, 690, 0.2, 0.2],
        [760, 1050, 0.24, 0.44],
        [1050, 560, 0.95, 0.68],
      ].flatMap(([from = 0, to = 0, seconds = 0, delay = 0]): Voice[] =>
        [1, 2, 3].map((height) => ({
          ...{ from: from * height, to: to * height },
          ...{ seconds, delay: delay + 1.6, volume: 0.24 / height },
        })),
      ),
      ...[0, 0.5, 0.9, 3, 3.3, 3.9, 4.6, 5.2, 5.4].flatMap((delay, index): Voice[] => [
        { from: 3200 + (index % 3) * 400, to: 4300, seconds: 0.09, volume: 0.07, delay },
        { from: 4300, to: 3400 + (index % 2) * 500, seconds: 0.11, volume: 0.07, delay: delay + 0.1 },
      ]),
    ],
  },
};
