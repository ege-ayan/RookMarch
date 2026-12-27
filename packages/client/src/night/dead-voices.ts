import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";

/** What the dead have to say. */
export const Cry = {
  groan: 0,
  snarl: 1,
  shriek: 2,
  gasp: 3,
  gurgle: 4,
  hiss: 5,
  bellow: 6,
  /** Of iron under strain. */
  grind: 7,
} as const;
export type Cry = (typeof Cry)[keyof typeof Cry];

/**
 * A voice from a throat: the pitch glides through `pitches`, in hertz, and the mouth opens and closes
 * through `vowels`, the frequencies that it lets through best. `rasp` is how much breath there is in it.
 */
export type DeadVoice = {
  pitches: readonly number[];
  vowels: readonly number[];
  seconds: number;
  volume: number;
  rasp: number;
};

const VOICES: Readonly<Record<Cry, readonly DeadVoice[]>> = {
  [Cry.groan]: [
    { pitches: [82, 96, 71], vowels: [320, 620, 360], seconds: 1.5, volume: 0.5, rasp: 0.12 },
    { pitches: [66, 74, 58], vowels: [420, 540, 280], seconds: 1.9, volume: 0.5, rasp: 0.16 },
    { pitches: [94, 88, 108, 76], vowels: [300, 760, 520, 330], seconds: 1.7, volume: 0.45, rasp: 0.1 },
    { pitches: [58, 63, 49], vowels: [260, 430, 240], seconds: 2.2, volume: 0.55, rasp: 0.2 },
  ],
  [Cry.snarl]: [
    { pitches: [120, 170, 105], vowels: [560, 1150, 620], seconds: 0.62, volume: 0.75, rasp: 0.4 },
    { pitches: [98, 148, 90], vowels: [480, 980, 540], seconds: 0.7, volume: 0.75, rasp: 0.45 },
  ],
  [Cry.shriek]: [
    { pitches: [240, 520, 610, 380], vowels: [900, 1500, 1750, 1100], seconds: 1.1, volume: 0.6, rasp: 0.35 },
    { pitches: [300, 430, 690, 420], vowels: [1000, 1350, 1900, 1200], seconds: 0.95, volume: 0.55, rasp: 0.35 },
  ],
  [Cry.gurgle]: [
    { pitches: [62, 118, 58, 104, 52], vowels: [240, 520, 230, 480, 210], seconds: 1.5, volume: 0.65, rasp: 0.5 },
    { pitches: [54, 96, 50, 88, 46], vowels: [210, 460, 220, 400, 190], seconds: 1.8, volume: 0.65, rasp: 0.55 },
  ],
  [Cry.hiss]: [
    { pitches: [180, 210, 150], vowels: [2100, 2600, 1700], seconds: 0.9, volume: 0.6, rasp: 1.6 },
    { pitches: [160, 240, 170], vowels: [1800, 2900, 2000], seconds: 0.7, volume: 0.6, rasp: 1.6 },
  ],
  [Cry.bellow]: [
    { pitches: [58, 92, 80, 44], vowels: [260, 720, 560, 220], seconds: 1.7, volume: 1.3, rasp: 0.5 },
    { pitches: [50, 78, 70, 40], vowels: [240, 640, 500, 200], seconds: 2, volume: 1.3, rasp: 0.6 },
  ],
  [Cry.grind]: [
    { pitches: [38, 52, 34, 46], vowels: [180, 1400, 300, 900], seconds: 1.9, volume: 1.3, rasp: 0.9 },
    { pitches: [33, 41, 47, 30], vowels: [220, 800, 1700, 260], seconds: 2.3, volume: 1.3, rasp: 0.9 },
  ],
  [Cry.gasp]: [
    { pitches: [110, 74, 46], vowels: [640, 380, 220], seconds: 0.7, volume: 0.55, rasp: 0.5 },
    { pitches: [86, 60, 40], vowels: [520, 330, 200], seconds: 0.85, volume: 0.55, rasp: 0.6 },
  ],
};

/** One of the ways to make a cry. `luck` is from 0 to 1 and picks it. */
export function deadVoice(cry: Cry, luck: number): DeadVoice {
  const voices = VOICES[cry];
  const voice = voices[Math.floor(luck * voices.length)] ?? voices[0];
  if (voice === undefined) {
    throw new RangeError("Nobody knows this cry.");
  }
  const pitch = 0.88 + ((luck * 17) % 1) * 0.24;
  return { ...voice, pitches: voice.pitches.map((hertz) => hertz * pitch) };
}

/** What one of a kind calls out while it looks for people. */
export const CALLS: Readonly<Record<ZombieKind, Cry>> = {
  [ZombieKind.shambler]: Cry.groan,
  [ZombieKind.jogger]: Cry.groan,
  [ZombieKind.sprinter]: Cry.shriek,
  [ZombieKind.drowned]: Cry.gurgle,
  [ZombieKind.howler]: Cry.groan,
  [ZombieKind.leaper]: Cry.hiss,
  [ZombieKind.doorman]: Cry.groan,
  [ZombieKind.ox]: Cry.bellow,
  [ZombieKind.oldIron]: Cry.grind,
};
