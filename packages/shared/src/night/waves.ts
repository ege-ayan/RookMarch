import { BOSSES, MINIBOSSES, SPECIALS, type Special, ZombieKind } from "./zombie-kinds.ts";

/** The sun rises once this wave is over. */
export const DAWN_WAVE = 100;

/** So many waves are an hour of the night, which ends with one of the great ones. */
export const WAVES_PER_HOUR = 10;
export const HOURS_OF_NIGHT = DAWN_WAVE / WAVES_PER_HOUR;
/** From 1 on. A night can begin with any of them. */
export const NIGHT_HOURS: readonly number[] = Array.from({ length: HOURS_OF_NIGHT }, (_, index) => index + 1);

/** So many people hold out together at most. */
export const NIGHT_PLAYERS = 4;

/** More of the dead are never up at the same time. */
export const MOST_ZOMBIES = 64;

/** How much more comes for one, two, three and four people. */
const PLAYER_FACTORS = [1, 1.8, 2.6, 3.4] as const;
const MOST_AT_ONCE = [28, 40, 52, MOST_ZOMBIES] as const;

/** The first hour grows quickly. After that a wave takes hardly longer than the one before. */
const SIZE = { first: 8, perWave: 3.2, evenUntil: 10, later: 4.6 } as const;
/** People get stronger all night long too, so that this never runs away from them. */
const HEALTH = { first: 100, perWave: 15, evenUntil: 10, later: 18 } as const;

export function playerFactor(players: number): number {
  return ofGroup(PLAYER_FACTORS, players);
}

/** How many ordinary ones come in a wave. */
export function waveSize(wave: number, players: number): number {
  const early = SIZE.first + SIZE.perWave * Math.min(wave, SIZE.evenUntil);
  const late = SIZE.later * Math.sqrt(Math.max(0, wave - SIZE.evenUntil));
  return Math.round(Math.round(early + late) * TWISTED_SIZE[twistOf(wave)] * playerFactor(players));
}

/** How many of them are up at the same time. */
export function mostAtOnce(wave: number, players: number): number {
  return Math.min(ofGroup(MOST_AT_ONCE, players), Math.round((10 + 2.5 * wave) * (0.7 + 0.3 * players)));
}

/** From which wave on each kind comes that is not ordinary. */
export const FIRST_WAVES: Readonly<Record<Special, number>> = {
  [ZombieKind.drowned]: 4,
  [ZombieKind.howler]: 5,
  [ZombieKind.leaper]: 6,
  [ZombieKind.doorman]: 8,
  [ZombieKind.conscript]: 11,
  [ZombieKind.cinder]: 13,
  [ZombieKind.courier]: 16,
  [ZombieKind.digger]: 21,
  [ZombieKind.sawbones]: 25,
  [ZombieKind.drummer]: 31,
  [ZombieKind.spitter]: 35,
  [ZombieKind.frostbite]: 41,
  [ZombieKind.wireman]: 51,
  [ZombieKind.shade]: 61,
  [ZombieKind.widow]: 71,
};
export const FIRST_CREEPERS = 12;
export const FIRST_TRENCHERS = 18;

/** Whom one of these has caught can only wait for a friend. */
const NEED_A_FRIEND: readonly ZombieKind[] = [ZombieKind.leaper];

/** Whether a kind comes at all in a night of so many people. Nobody who plays alone meets what takes two. */
export function comesFor(kind: ZombieKind, players: number): boolean {
  return players > 1 || !NEED_A_FRIEND.includes(kind);
}

/** The kinds of special dead that may come in a wave, the newest first. */
export function specialKinds(wave: number, players: number): Special[] {
  return SPECIALS.filter((kind) => FIRST_WAVES[kind] <= wave && comesFor(kind, players)).toReversed();
}

/** A few more each wave at first, and later one more every few waves. */
const SPECIALS_GROW = { from: 2, every: 3, until: 38, laterEvery: 10 } as const;

/** How many of those come in a wave. */
export function specialCount(wave: number, players: number): number {
  const { from, every, until, laterEvery } = SPECIALS_GROW;
  const count = (Math.min(wave, until) - from) / every + Math.max(0, wave - until) / laterEvery;
  return specialKinds(wave, players).length === 0 ? 0 : Math.max(1, Math.round(count * playerFactor(players)));
}

/** In which waves of an hour the minibosses come: always a new one in the one, and later a known one in the other. */
const MINIBOSS_WAVES = { fresh: 7, known: 3, knownFrom: 23 } as const;

/** Those that a wave is remembered for, if any. */
export function heaviesOf(wave: number): ZombieKind[] {
  const hour = hourOf(wave);
  const place = wave % WAVES_PER_HOUR;
  if (place === 0) {
    const boss = BOSSES[hour - 1];
    // In the second half of the night nobody comes alone.
    const company = hour > HOURS_OF_NIGHT / 2 ? [minibossAt(wave)] : [];
    return boss === undefined ? [] : [boss, ...company];
  }
  if (place === MINIBOSS_WAVES.fresh) {
    const fresh = MINIBOSSES[hour - 1];
    return fresh === undefined ? packOf(hour) : [fresh];
  }
  return place === MINIBOSS_WAVES.known && wave >= MINIBOSS_WAVES.knownFrom ? [minibossAt(wave)] : [];
}

/** Once all of them have come, several come together. */
function packOf(hour: number): ZombieKind[] {
  return Array.from({ length: hour - MINIBOSSES.length + 1 }, (_, index) => {
    return MINIBOSSES[(hour + index * 3) % MINIBOSSES.length] ?? ZombieKind.ox;
  });
}

/** One of those that people have met by then. Always the same one for the same wave. */
function minibossAt(wave: number): ZombieKind {
  const met = Math.min(MINIBOSSES.length, hourOf(wave) - 1);
  return MINIBOSSES[(wave * 3) % Math.max(1, met)] ?? ZombieKind.ox;
}

/** From 1 on. */
export function hourOf(wave: number): number {
  return Math.ceil(wave / WAVES_PER_HOUR);
}

/** The wave that an hour begins with. */
export function firstWaveOf(hour: number): number {
  return (hour - 1) * WAVES_PER_HOUR + 1;
}

/** What makes a few waves unlike all others. */
export const Twist = {
  none: 0,
  /** Everybody runs. */
  stampede: 1,
  /** One cannot see further than across a street. */
  fog: 2,
  /** Nobody walks upright. */
  crawl: 3,
  /** Everybody wears iron. */
  iron: 4,
  /** Every special one carries a satchel. */
  powder: 5,
  /** The lamps are out, and the special ones can hardly be seen. */
  blackout: 6,
} as const;
export type Twist = (typeof Twist)[keyof typeof Twist];

const TWISTS_IN_TURN = [Twist.stampede, Twist.fog, Twist.crawl, Twist.iron, Twist.powder, Twist.blackout] as const;
/** From this wave on, every so often. */
const TWISTS_COME = { from: 9, every: 5 } as const;

export function twistOf(wave: number): Twist {
  const since = wave - TWISTS_COME.from;
  return since >= 0 && since % TWISTS_COME.every === 0
    ? (TWISTS_IN_TURN[(since / TWISTS_COME.every) % TWISTS_IN_TURN.length] ?? Twist.none)
    : Twist.none;
}

/** What is worse comes in smaller numbers. */
const TWISTED_SIZE: Readonly<Record<Twist, number>> = {
  [Twist.none]: 1,
  [Twist.stampede]: 0.8,
  [Twist.fog]: 1,
  [Twist.crawl]: 1.1,
  [Twist.iron]: 0.7,
  [Twist.powder]: 0.9,
  [Twist.blackout]: 0.9,
};

/** The only kind of special dead in a twisted wave, null where any of them comes. */
export function onlySpecialOf(twist: Twist): Special | null {
  if (twist === Twist.powder) {
    return ZombieKind.courier;
  }
  return twist === Twist.blackout ? ZombieKind.shade : null;
}

/** What an ordinary one can take. How many people there are makes no difference to that. */
export function commonHealth(wave: number): number {
  const { first, perWave, evenUntil, later } = HEALTH;
  return first + perWave * (Math.min(wave, evenUntil) - 1) + later * Math.max(0, wave - evenUntil);
}

/** Which share of the ordinary ones is of which kind. All others walk. */
export type Paces = { sprinters: number; joggers: number; creepers: number; trenchers: number };

export function paceShares(wave: number): Paces {
  const twist = twistOf(wave);
  if (twist === Twist.stampede) {
    return { sprinters: 0.85, joggers: 0.15, creepers: 0, trenchers: 0 };
  }
  if (twist === Twist.crawl) {
    return { sprinters: 0, joggers: 0, creepers: 0.9, trenchers: 0 };
  }
  const creepers = wave < FIRST_CREEPERS ? 0 : Math.min(0.15, 0.03 * (wave - FIRST_CREEPERS + 1));
  const usualTrenchers = wave < FIRST_TRENCHERS ? 0 : Math.min(0.2, 0.02 * (wave - FIRST_TRENCHERS + 1));
  const trenchers = twist === Twist.iron ? 0.8 : usualTrenchers;
  const rest = 1 - creepers - trenchers;
  const sprinters = Math.min(0.45, Math.max(0, 0.05 * (wave - 3))) * rest;
  return { sprinters, joggers: Math.min(0.9 * rest - sprinters, 0.12 * (wave - 1)), creepers, trenchers };
}

/** What a blow takes from someone, up to so many waves. */
const BLOWS = [
  { until: 5, damage: 20 },
  { until: 14, damage: 25 },
  { until: 39, damage: 30 },
  { until: 69, damage: 36 },
] as const;
const HARDEST_BLOW = 42;

export function blowDamage(wave: number): number {
  return BLOWS.find(({ until }) => wave <= until)?.damage ?? HARDEST_BLOW;
}

/** The time on the church clock when a wave comes, in minutes after midnight. The night goes from eight to six. */
const NIGHTFALL = 20 * 60;
const MINUTES_PER_WAVE = 6;
const MINUTES_PER_DAY = 24 * 60;

export function clockAt(wave: number): { hours: number; minutes: number } {
  const all = (NIGHTFALL + (wave - 1) * MINUTES_PER_WAVE) % MINUTES_PER_DAY;
  return { hours: Math.floor(all / 60), minutes: all % 60 };
}

function ofGroup(values: readonly number[], players: number): number {
  return values[Math.min(values.length, Math.max(1, players)) - 1] ?? 1;
}
