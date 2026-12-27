import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";

/** What the dead have to say. */
export const Cry = { groan: 0, snarl: 1, shriek: 2, gasp: 3 } as const;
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
};
