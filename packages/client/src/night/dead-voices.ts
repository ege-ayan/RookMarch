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
  sob: 8,
  /** Hardly more than breath. */
  whisper: 9,
  cackle: 10,
  /** Teeth, in the cold. */
  chatter: 11,
  wheeze: 12,
  /** Somebody who once had a good voice. */
  aria: 13,
  /** A note that goes through walls. */
  highNote: 14,
  /** Sounds like somebody who can still be helped. */
  plea: 15,
  /** Clears its throat, so as not to intrude. */
  courtesy: 16,
  /** Has given orders all its life. */
  order: 17,
  giggle: 18,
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
  [Cry.sob]: [
    {
      pitches: [330, 290, 340, 260, 300, 220],
      vowels: [700, 420, 720, 400, 640, 340],
      seconds: 2.1,
      volume: 0.5,
      rasp: 0.25,
    },
    { pitches: [360, 310, 240, 290, 210], vowels: [760, 460, 380, 600, 320], seconds: 1.8, volume: 0.5, rasp: 0.25 },
  ],
  [Cry.whisper]: [
    { pitches: [70, 64, 74], vowels: [1500, 2300, 1100, 1900], seconds: 1.3, volume: 0.4, rasp: 3 },
    { pitches: [62, 70, 58], vowels: [1900, 1200, 2500, 1400], seconds: 1.6, volume: 0.4, rasp: 3 },
  ],
  [Cry.cackle]: [
    {
      pitches: [150, 210, 140, 200, 130, 190, 110],
      vowels: [500, 1100, 480, 1050, 460, 980, 400],
      seconds: 1.5,
      volume: 1.2,
      rasp: 0.35,
    },
    {
      pitches: [120, 180, 110, 170, 100, 90],
      vowels: [460, 980, 440, 900, 420, 300],
      seconds: 1.7,
      volume: 1.2,
      rasp: 0.4,
    },
  ],
  [Cry.chatter]: [
    {
      pitches: [130, 90, 135, 88, 128, 86, 120],
      vowels: [1300, 500, 1350, 480, 1280, 500, 900],
      seconds: 0.9,
      volume: 0.5,
      rasp: 0.8,
    },
    { pitches: [110, 80, 115, 78, 108], vowels: [1200, 460, 1240, 450, 1000], seconds: 0.75, volume: 0.5, rasp: 0.9 },
  ],
  [Cry.wheeze]: [
    { pitches: [140, 170, 120], vowels: [900, 1500, 700], seconds: 1.4, volume: 0.6, rasp: 1.3 },
    { pitches: [120, 150, 100], vowels: [800, 1350, 620], seconds: 1.6, volume: 0.6, rasp: 1.4 },
  ],
  [Cry.aria]: [
    { pitches: [147, 175, 220, 196, 147], vowels: [560, 720, 820, 640, 420], seconds: 2.4, volume: 1.2, rasp: 0.12 },
    { pitches: [131, 156, 131, 98], vowels: [520, 760, 600, 380], seconds: 2.2, volume: 1.2, rasp: 0.14 },
  ],
  [Cry.highNote]: [
    {
      pitches: [440, 880, 910, 870, 915, 872, 918, 875, 1046, 1040],
      vowels: [700, 900, 980, 900, 980, 900, 980, 920, 1200, 900],
      seconds: 3.4,
      volume: 1.5,
      rasp: 0.06,
    },
  ],
  [Cry.plea]: [
    { pitches: [150, 190, 140, 165, 118], vowels: [420, 640, 380, 700, 340], seconds: 1.3, volume: 0.65, rasp: 0.18 },
    { pitches: [165, 215, 150, 128], vowels: [380, 760, 520, 330], seconds: 1.1, volume: 0.65, rasp: 0.2 },
    { pitches: [140, 170, 176, 120, 108], vowels: [340, 600, 780, 420, 300], seconds: 1.6, volume: 0.6, rasp: 0.22 },
  ],
  [Cry.courtesy]: [
    { pitches: [92, 84, 60, 98, 86], vowels: [340, 300, 220, 360, 300], seconds: 0.9, volume: 0.9, rasp: 0.35 },
    { pitches: [88, 104, 96, 82], vowels: [320, 520, 440, 300], seconds: 1.2, volume: 0.9, rasp: 0.2 },
  ],
  [Cry.order]: [
    {
      pitches: [120, 160, 110, 150, 105, 190, 90],
      vowels: [420, 980, 400, 900, 380, 1250, 420],
      seconds: 1.3,
      volume: 1.3,
      rasp: 0.5,
    },
    { pitches: [130, 175, 118, 205, 96], vowels: [440, 1050, 420, 1320, 440], seconds: 0.95, volume: 1.3, rasp: 0.55 },
  ],
  [Cry.giggle]: [
    {
      pitches: [420, 520, 400, 510, 390, 500, 370, 470],
      vowels: [900, 1500, 880, 1480, 860, 1440, 820, 1300],
      seconds: 1.2,
      volume: 0.45,
      rasp: 0.5,
    },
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
  [ZombieKind.guest]: Cry.groan,
  [ZombieKind.runner]: Cry.shriek,
  [ZombieKind.creeper]: Cry.hiss,
  [ZombieKind.trencher]: Cry.groan,
  [ZombieKind.drowned]: Cry.gurgle,
  [ZombieKind.howler]: Cry.groan,
  [ZombieKind.leaper]: Cry.hiss,
  [ZombieKind.doorman]: Cry.courtesy,
  [ZombieKind.cinder]: Cry.gasp,
  [ZombieKind.courier]: Cry.shriek,
  [ZombieKind.digger]: Cry.snarl,
  [ZombieKind.wireman]: Cry.chatter,
  [ZombieKind.shade]: Cry.whisper,
  [ZombieKind.widow]: Cry.sob,
  [ZombieKind.patient]: Cry.giggle,
  [ZombieKind.porter]: Cry.wheeze,
  [ZombieKind.impostor]: Cry.plea,
  [ZombieKind.butcher]: Cry.bellow,
  [ZombieKind.stoker]: Cry.bellow,
  [ZombieKind.concierge]: Cry.courtesy,
  [ZombieKind.soprano]: Cry.aria,
  [ZombieKind.foreman]: Cry.grind,
  [ZombieKind.marshal]: Cry.order,
  [ZombieKind.walker]: Cry.groan,
  [ZombieKind.ox]: Cry.bellow,
};
