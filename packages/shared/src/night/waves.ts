import { type Boss, type Common, type Heavy, isBoss, type Special, ZombieKind } from "./zombie-kinds.ts";

/** So many waves are an act of the night, which ends with one of the great ones. */
export const WAVES_PER_ACT = 3;

/** So many people hold out together at most. */
export const NIGHT_PLAYERS = 4;

/** More of the dead are never up at the same time. */
export const MOST_ZOMBIES = 64;

/** How much more comes for one, two, three and four people, and how many more of them at once. */
const PLAYER_FACTORS = [1, 1.7, 2.3, 2.9] as const;
const AT_ONCE_FACTORS = [1, 1.35, 1.7, 2] as const;

/** Which share of the ordinary ones is of which kind. All others are guests. */
export type Mix = Readonly<Partial<Record<Exclude<Common, typeof ZombieKind.guest>, number>>>;

export type WavePlan = {
  /** What an ordinary one can take. How many people there are makes no difference to that. */
  health: number;
  /** What a blow takes from somebody. */
  blow: number;
  /** How many ordinary ones come for somebody alone. In a wave with a boss they come for as long as it stands. */
  count: number;
  /** How many of them are up at the same time, for somebody alone. */
  atOnce: number;
  /** Seconds from one of them to the next. */
  every: number;
  mix: Mix;
  specials: readonly Special[];
  heavies: readonly Heavy[];
  /** Whether they rather come up inside than through the windows. */
  comesInside?: boolean;
  /** So many seconds into the wave the fuse blows, until somebody starts the generator. */
  fuseBlowsAfter?: number;
  /** How many more run in after the night has seemed to be over. */
  encore?: number;
};

const { runner, creeper, trencher } = ZombieKind;
const { shade, leaper, porter, courier, drowned, patient, widow } = ZombieKind;
const { cinder, howler, impostor, doorman, digger, wireman } = ZombieKind;

/** Every wave of the night. None is like another. */
const WAVES: readonly WavePlan[] = [
  // Wake-Up Call
  {
    ...{ health: 100, blow: 20, count: 26, atOnce: 14, every: 0.8, mix: { [runner]: 0.15 } },
    ...{ specials: [], heavies: [] },
  },
  // Lights Out
  {
    ...{ health: 125, blow: 20, count: 34, atOnce: 16, every: 0.7, mix: { [runner]: 0.35 } },
    ...{ specials: [shade, leaper, shade, shade], heavies: [], fuseBlowsAfter: 14 },
  },
  // The Concierge
  {
    ...{ health: 150, blow: 22, count: 0, atOnce: 9, every: 1.6, mix: { [runner]: 0.3 } },
    ...{ specials: [], heavies: [ZombieKind.concierge] },
  },
  // Room Service
  {
    ...{ health: 185, blow: 24, count: 40, atOnce: 18, every: 0.65, mix: { [runner]: 0.35, [creeper]: 0.15 } },
    ...{ specials: [porter, courier, porter, drowned, courier, porter], heavies: [], comesInside: true },
  },
  // Do Not Disturb
  {
    ...{ health: 220, blow: 26, count: 9, atOnce: 3, every: 7, mix: { [creeper]: 1 } },
    ...{ specials: [patient, patient, patient, widow, patient, patient], heavies: [], comesInside: true },
  },
  // The Soprano
  {
    ...{ health: 260, blow: 26, count: 0, atOnce: 8, every: 2.4, mix: { [runner]: 0.4 } },
    ...{ specials: [], heavies: [ZombieKind.soprano] },
  },
  // Kitchen Fire
  {
    ...{ health: 310, blow: 28, count: 44, atOnce: 20, every: 0.6, mix: { [runner]: 0.4, [trencher]: 0.15 } },
    ...{ specials: [cinder, cinder, cinder, howler, cinder, cinder], heavies: [ZombieKind.butcher] },
  },
  // Checking Out
  {
    ...{ health: 370, blow: 28, count: 30, atOnce: 20, every: 0.6, mix: { [runner]: 0.5, [creeper]: 0.15 } },
    ...{ specials: [leaper, courier, drowned], heavies: [], encore: 44 },
  },
  // The Foreman
  {
    ...{ health: 440, blow: 30, count: 0, atOnce: 12, every: 1.3, mix: { [runner]: 0.3, [trencher]: 0.3 } },
    ...{ specials: [], heavies: [ZombieKind.foreman] },
  },
  // Familiar Faces
  {
    ...{ health: 520, blow: 32, count: 46, atOnce: 20, every: 0.6, mix: { [runner]: 0.5, [trencher]: 0.2 } },
    ...{ specials: [impostor, doorman, digger, impostor, wireman, impostor, doorman, digger], heavies: [] },
  },
  // Full House
  {
    ...{ health: 620, blow: 34, count: 84, atOnce: 30, every: 0.4 },
    ...{ mix: { [runner]: 0.55, [creeper]: 0.15, [trencher]: 0.15 } },
    ...{
      specials: [howler, porter, cinder, leaper, wireman, courier, shade, patient, drowned, doorman, courier, digger],
      heavies: [ZombieKind.stoker],
    },
  },
  // The Field Marshal
  {
    ...{ health: 740, blow: 36, count: 0, atOnce: 14, every: 1.2, mix: { [runner]: 0.5, [trencher]: 0.2 } },
    ...{ specials: [], heavies: [ZombieKind.marshal] },
  },
];

/** The sun rises once this wave is over. */
export const DAWN_WAVE = WAVES.length;
/** From 1 on. A night can begin with any of them. */
export const ACTS: readonly number[] = Array.from({ length: DAWN_WAVE / WAVES_PER_ACT }, (_, index) => index + 1);

const [FIRST_WAVE] = WAVES;

/** Waves count from 1. */
export function waveAt(wave: number): WavePlan {
  const plan = WAVES[Math.min(DAWN_WAVE, Math.max(1, wave)) - 1] ?? FIRST_WAVE;
  if (plan === undefined) {
    throw new Error("A night has at least one wave.");
  }
  return plan;
}

export function playerFactor(players: number): number {
  return ofGroup(PLAYER_FACTORS, players);
}

/** How many ordinary ones are up at the same time. */
export function mostAtOnce(wave: number, players: number): number {
  return Math.min(MOST_ZOMBIES, Math.round(waveAt(wave).atOnce * ofGroup(AT_ONCE_FACTORS, players)));
}

/** The one that a wave is fought against, null for all others. */
export function bossOf(wave: number): Boss | null {
  return waveAt(wave).heavies.find(isBoss) ?? null;
}

/** Whom one of these has caught can only wait for a friend. */
const NEED_A_FRIEND: readonly ZombieKind[] = [ZombieKind.leaper];

/** Whether a kind comes at all in a night of so many people. Nobody who plays alone meets what takes two. */
export function comesFor(kind: ZombieKind, players: number): boolean {
  return players > 1 || !NEED_A_FRIEND.includes(kind);
}

/** The special dead of a wave in the order in which they come. More people get the same ones more often. */
export function specialsOf(wave: number, players: number): Special[] {
  const { specials } = waveAt(wave);
  const possible = specials.filter((kind) => comesFor(kind, players));
  const count = Math.round(possible.length * playerFactor(players));
  return Array.from({ length: count }, (_, index) => possible[index % possible.length] ?? ZombieKind.shade);
}

/** The first wave in which a kind comes. */
export function firstWaveWith(kind: ZombieKind): number {
  const isIn = ({ mix, specials, heavies }: WavePlan): boolean => {
    return kind === ZombieKind.guest || kind in mix || [...specials, ...heavies].some((one) => one === kind);
  };
  return WAVES.findIndex(isIn) + 1;
}

/** From 1 on. */
export function actOf(wave: number): number {
  return Math.ceil(Math.max(1, wave) / WAVES_PER_ACT);
}

/** The wave that an act begins with. */
export function firstWaveOf(act: number): number {
  return (act - 1) * WAVES_PER_ACT + 1;
}

/** The time on the hotel clock when a wave comes. The night goes from midnight to six. */
const MINUTES_PER_WAVE = 30;

export function clockAt(wave: number): { hours: number; minutes: number } {
  const all = (wave - 1) * MINUTES_PER_WAVE;
  return { hours: Math.floor(all / 60), minutes: all % 60 };
}

function ofGroup(values: readonly number[], players: number): number {
  return values[Math.min(values.length, Math.max(1, players)) - 1] ?? 1;
}
