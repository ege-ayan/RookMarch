import type { Voice } from "./shot-voices.ts";

/** Several sounds that belong together. */
export type Chord = { hisses: readonly Voice[]; tones: readonly Voice[] };

const beats = (count: number, every: number, voice: Voice): Voice[] =>
  Array.from({ length: count }, (_, index) => ({ ...voice, delay: index * every }));

/** What the night has to say besides its cries. */
export const NightSound = {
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
  flames: "flames",
  organ: "organ",
  /** One of the great ones has come. */
  herald: "herald",
  /** And is no more. */
  triumph: "triumph",
  act: "act",
  shatter: "shatter",
  /** They come in: through a window, the ceiling, a fireplace, out of a lift or a drawer. */
  pane: "pane",
  plaster: "plaster",
  soot: "soot",
  liftBell: "liftBell",
  drawer: "drawer",
  /** The telephones of all rooms at once. */
  telephones: "telephones",
  /** Struck once, and correctly. */
  deskBell: "deskBell",
  card: "card",
  /** Something stood still in the very moment in which it was seen. */
  caught: "caught",
  fuse: "fuse",
  crash: "crash",
  blizzard: "blizzard",
  /** A cock crows, hours too early, and birds wake up. */
  cockcrow: "cockcrow",
  /** The clock runs back. */
  rewind: "rewind",
  /** A streak of kills has got somebody one step further, or has come to nothing. */
  heat: "heat",
  cooled: "cooled",
  polish: "polish",
  /** What a house does by itself at night, or so one hopes. */
  creak: "creak",
  knock: "knock",
  steps: "steps",
  farTelephone: "farTelephone",
  scratching: "scratching",
  door: "door",
  /** Somebody plays the piano who has not got all of their fingers. */
  piano: "piano",
} as const;
export type NightSound = (typeof NightSound)[keyof typeof NightSound];

/** The two bells of a telephone, rung for a second at a time. */
const telephone = (times: number, volume: number, pitch: number, delay = 0): Voice[] =>
  Array.from({ length: times }, (_, ring) =>
    [1, 1.26].flatMap((height): Voice[] =>
      beats(14, 0.07, { from: pitch * height, to: pitch * height * 0.99, seconds: 0.11, volume }).map((voice) => ({
        ...voice,
        delay: delay + ring * 1.9 + (voice.delay ?? 0) + (height === 1 ? 0 : 0.035),
      })),
    ),
  ).flat();

const chime = (pitches: readonly number[], every: number, seconds: number, volume: number): Voice[] =>
  pitches.flatMap((pitch, index): Voice[] => [
    { from: pitch, to: pitch * 0.995, seconds, volume, delay: index * every },
    { from: pitch * 2, to: pitch * 1.99, seconds: seconds * 0.6, volume: volume * 0.35, delay: index * every },
  ]);

export const NIGHT_SOUNDS: Readonly<Record<NightSound, Chord>> = {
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
  [NightSound.act]: { hisses: [], tones: chime([330, 262, 294, 196], 0.55, 2.2, 0.26) },
  [NightSound.shatter]: {
    hisses: [
      { from: 9000, to: 3000, seconds: 0.25, volume: 0.7 },
      { from: 7000, to: 2400, seconds: 0.5, volume: 0.4, delay: 0.08 },
    ],
    tones: [2637, 3322, 2217, 3951].map((pitch, index) => {
      return { from: pitch, to: pitch * 0.98, seconds: 0.3, volume: 0.1, delay: index * 0.05 };
    }),
  },
  [NightSound.pane]: {
    hisses: [
      { from: 8400, to: 3200, seconds: 0.16, volume: 0.55 },
      { from: 6200, to: 2600, seconds: 0.5, volume: 0.3, delay: 0.07 },
      { from: 900, to: 200, seconds: 0.2, volume: 0.4 },
    ],
    tones: [3135, 3951, 2489, 4699, 3520].map((pitch, index) => {
      return { from: pitch, to: pitch * 0.97, seconds: 0.22, volume: 0.07, delay: 0.04 + index * 0.06 };
    }),
  },
  [NightSound.plaster]: {
    hisses: [
      { from: 1500, to: 180, seconds: 0.4, volume: 0.8 },
      ...beats(5, 0.11, { from: 2600, to: 700, seconds: 0.08, volume: 0.3 }),
    ],
    tones: [
      { from: 120, to: 60, seconds: 0.14, volume: 0.5 },
      { from: 90, to: 30, seconds: 0.3, volume: 1, delay: 0.42 },
    ],
  },
  [NightSound.soot]: {
    hisses: [
      { from: 700, to: 160, seconds: 0.9, volume: 0.7 },
      { from: 260, to: 900, seconds: 0.5, volume: 0.4 },
    ],
    tones: [{ from: 64, to: 40, seconds: 0.5, volume: 0.6 }],
  },
  // It is always polite.
  [NightSound.liftBell]: {
    hisses: [{ from: 1300, to: 500, seconds: 0.8, volume: 0.3, delay: 0.35 }],
    tones: [...chime([1318], 0, 1.4, 0.3), { from: 70, to: 52, seconds: 0.9, volume: 0.4, delay: 0.3 }],
  },
  [NightSound.drawer]: {
    hisses: [
      { from: 1900, to: 900, seconds: 0.55, volume: 0.5 },
      { from: 5000, to: 1200, seconds: 0.06, volume: 0.7, delay: 0.55 },
    ],
    tones: [
      { from: 190, to: 240, seconds: 0.5, volume: 0.16 },
      { from: 140, to: 90, seconds: 0.5, volume: 0.7, delay: 0.55 },
      { from: 417, to: 410, seconds: 0.7, volume: 0.18, delay: 0.55 },
    ],
  },
  [NightSound.telephones]: {
    hisses: [],
    tones: [...telephone(3, 0.14, 1480), ...telephone(3, 0.09, 1318, 0.4), ...telephone(2, 0.06, 1661, 0.9)],
  },
  [NightSound.deskBell]: {
    hisses: [{ from: 7000, to: 2000, seconds: 0.03, volume: 0.3, delay: 1 }],
    tones: [
      { from: 2093, to: 2090, seconds: 2.6, volume: 0.5, delay: 1 },
      { from: 4220, to: 4210, seconds: 1.8, volume: 0.2, delay: 1 },
      { from: 6271, to: 6260, seconds: 1, volume: 0.1, delay: 1 },
      { from: 52, to: 40, seconds: 1.4, volume: 0.6, delay: 1 },
    ],
  },
  [NightSound.card]: {
    hisses: [
      { from: 3400, to: 1500, seconds: 0.12, volume: 0.35, delay: 0.5 },
      { from: 2600, to: 300, seconds: 0.09, volume: 1, delay: 1.2 },
    ],
    tones: [
      { from: 110, to: 44, seconds: 0.5, volume: 1, delay: 1.2 },
      ...[98, 147, 208].map((pitch) => ({ from: pitch, to: pitch, seconds: 1.6, volume: 0.28, delay: 1.2 })),
    ],
  },
  // Two strings that are nearly the same, high and dry.
  [NightSound.caught]: {
    hisses: [{ from: 5200, to: 3600, seconds: 0.5, volume: 0.25 }],
    tones: [
      { from: 1864, to: 1868, seconds: 0.9, volume: 0.13 },
      { from: 1976, to: 1970, seconds: 0.9, volume: 0.13 },
      { from: 55, to: 41, seconds: 0.6, volume: 0.8 },
    ],
  },
  [NightSound.fuse]: {
    hisses: [
      { from: 8000, to: 1200, seconds: 0.18, volume: 0.9 },
      { from: 600, to: 80, seconds: 1.8, volume: 0.5, delay: 0.1 },
    ],
    tones: [
      { from: 200, to: 24, seconds: 2.2, volume: 0.8 },
      { from: 100, to: 18, seconds: 2.6, volume: 0.8, delay: 0.05 },
    ],
  },
  [NightSound.crash]: {
    hisses: [
      { from: 2400, to: 900, seconds: 0.5, volume: 0.35 },
      { from: 9000, to: 1800, seconds: 0.7, volume: 1.4, delay: 0.75 },
      { from: 1200, to: 90, seconds: 1, volume: 1.4, delay: 0.75 },
      ...beats(9, 0.13, { from: 8000, to: 4000, seconds: 0.07, volume: 0.3 }).map((voice) => ({
        ...voice,
        delay: 0.95 + (voice.delay ?? 0),
      })),
    ],
    tones: [
      { from: 80, to: 26, seconds: 0.9, volume: 1.4, delay: 0.75 },
      ...[2093, 2794, 3520, 4186, 2349, 3136].map((pitch, index) => {
        return { from: pitch, to: pitch * 0.98, seconds: 0.6, volume: 0.12, delay: 0.78 + index * 0.07 };
      }),
    ],
  },
  [NightSound.blizzard]: {
    hisses: [
      { from: 900, to: 2600, seconds: 0.6, volume: 0.7 },
      { from: 2600, to: 700, seconds: 0.7, volume: 0.7, delay: 0.5 },
    ],
    tones: chime([1568, 1865, 2093, 2349], 0.13, 0.8, 0.06),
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
  // Every tick comes sooner than the last one, and something breathes in.
  [NightSound.rewind]: {
    hisses: [
      ...Array.from({ length: 22 }, (_, index): Voice => {
        return { from: 5200, to: 2600, seconds: 0.03, volume: 0.45, delay: 2.4 * (1 - (1 - index / 22) ** 1.9) };
      }),
      { from: 160, to: 3800, seconds: 2.5, volume: 0.8 },
    ],
    tones: [
      { from: 40, to: 330, seconds: 2.5, volume: 0.6 },
      { from: 60, to: 26, seconds: 1.6, volume: 1.4, delay: 2.5 },
      ...[73.4, 110, 155.6, 207.7].map((pitch) => {
        return { from: pitch, to: pitch * 0.94, seconds: 2.4, volume: 0.4, delay: 2.5 };
      }),
    ],
  },
  [NightSound.heat]: {
    hisses: [{ from: 500, to: 3200, seconds: 0.35, volume: 0.35 }],
    tones: [
      { from: 98, to: 196, seconds: 0.3, volume: 0.4 },
      ...[196, 294, 392].map((pitch) => ({ from: pitch, to: pitch, seconds: 0.7, volume: 0.16, delay: 0.26 })),
    ],
  },
  [NightSound.cooled]: {
    hisses: [{ from: 1800, to: 200, seconds: 0.7, volume: 0.25 }],
    tones: [{ from: 196, to: 92, seconds: 0.5, volume: 0.2 }],
  },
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
  [NightSound.creak]: {
    hisses: [],
    tones: beats(9, 0.085, { from: 210, to: 168, seconds: 0.07, volume: 0.22 }).map((voice, index) => ({
      ...voice,
      from: 190 + index * 11,
      to: 160 + index * 9,
    })),
  },
  [NightSound.knock]: {
    hisses: beats(3, 0.34, { from: 900, to: 200, seconds: 0.07, volume: 0.5 }),
    tones: beats(3, 0.34, { from: 170, to: 90, seconds: 0.12, volume: 0.7 }),
  },
  [NightSound.steps]: {
    hisses: beats(5, 0.62, { from: 380, to: 110, seconds: 0.12, volume: 0.5 }),
    tones: beats(5, 0.62, { from: 82, to: 48, seconds: 0.16, volume: 0.6 }),
  },
  [NightSound.farTelephone]: { hisses: [], tones: telephone(2, 0.05, 1240) },
  [NightSound.scratching]: {
    hisses: beats(7, 0.16, { from: 2800, to: 1300, seconds: 0.11, volume: 0.28 }),
    tones: [],
  },
  [NightSound.door]: {
    hisses: [{ from: 1400, to: 120, seconds: 0.25, volume: 0.7, delay: 0.9 }],
    tones: [
      { from: 330, to: 540, seconds: 0.8, volume: 0.1 },
      { from: 412, to: 660, seconds: 0.8, volume: 0.06, delay: 0.05 },
      { from: 96, to: 48, seconds: 0.3, volume: 0.9, delay: 0.9 },
    ],
  },
  [NightSound.piano]: {
    hisses: [],
    tones: chime([523, 494, 523, 440, 415], 0.62, 1.8, 0.09),
  },
};
