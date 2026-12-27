import { SPECIALS, ZombieKind } from "./zombie-kinds.ts";

/** The night is won once this wave is over. Whoever stays on leaves it to luck. */
export const DAWN_WAVE = 10;

/** So many people hold out together at most. */
export const NIGHT_PLAYERS = 4;

/** More of the dead are never up at the same time. */
export const MOST_ZOMBIES = 64;

/** How much more comes for one, two, three and four people. */
const PLAYER_FACTORS = [1, 1.8, 2.6, 3.4] as const;
const MOST_AT_ONCE = [28, 40, 52, MOST_ZOMBIES] as const;

const HEALTH = { first: 100, perWave: 15, evenUntil: 10, growth: 1.06 } as const;

export function playerFactor(players: number): number {
  return ofGroup(PLAYER_FACTORS, players);
}

/** How many of the dead come in a wave. */
export function waveSize(wave: number, players: number): number {
  return Math.round(Math.round(8 + 3.2 * wave + 0.1 * wave ** 2) * playerFactor(players));
}

/** How many of them are up at the same time. */
export function mostAtOnce(wave: number, players: number): number {
  return Math.min(ofGroup(MOST_AT_ONCE, players), Math.round((10 + 2.5 * wave) * (0.7 + 0.3 * players)));
}

/** From which wave on each kind comes that is not ordinary. Every wave brings something new. */
const FIRST_WAVES: readonly (readonly [kind: ZombieKind, wave: number])[] = [
  [ZombieKind.drowned, 4],
  [ZombieKind.howler, 5],
  [ZombieKind.leaper, 6],
  [ZombieKind.doorman, 8],
];

/** The kinds of special dead that may come in a wave, the newest first. */
export function specialKinds(wave: number): ZombieKind[] {
  return FIRST_WAVES.filter(([kind, first]) => first <= wave && SPECIALS.some((one) => one === kind))
    .map(([kind]) => kind)
    .toReversed();
}

/** How many of those come in a wave. */
export function specialCount(wave: number, players: number): number {
  return specialKinds(wave).length === 0 ? 0 : Math.max(1, Math.round(((wave - 2) / 3) * playerFactor(players)));
}

/** The one that a wave is remembered for, if any. */
export function heavyOf(wave: number): ZombieKind | null {
  if (wave % DAWN_WAVE === 0) {
    return ZombieKind.oldIron;
  }
  return wave % DAWN_WAVE === 7 ? ZombieKind.ox : null;
}

/** What an ordinary one can take. How many people there are makes no difference to that. */
export function commonHealth(wave: number): number {
  const even = HEALTH.first + HEALTH.perWave * (Math.min(wave, HEALTH.evenUntil) - 1);
  return Math.round(even * HEALTH.growth ** Math.max(0, wave - HEALTH.evenUntil));
}

/** Which share of the ordinary ones runs, and which one jogs. The others walk. */
export function paceShares(wave: number): { sprinters: number; joggers: number } {
  const sprinters = Math.min(0.45, Math.max(0, 0.05 * (wave - 3)));
  return { sprinters, joggers: Math.min(0.9 - sprinters, 0.12 * (wave - 1)) };
}

/** What a blow takes from someone. */
export function blowDamage(wave: number): number {
  if (wave <= 5) {
    return 20;
  }
  return wave < 15 ? 25 : 30;
}

function ofGroup(values: readonly number[], players: number): number {
  return values[Math.min(values.length, Math.max(1, players)) - 1] ?? 1;
}
