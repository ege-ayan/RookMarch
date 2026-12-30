import { NightPhase } from "@rookmarch/shared/night/night-state";
import { Omen } from "@rookmarch/shared/night/omens";
import { bossOf } from "@rookmarch/shared/night/waves";
import { type Boss, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import type { Team } from "@rookmarch/shared/team";

import {
  ANTHEMS,
  COLOSSUS,
  CONCIERGE,
  DO_NOT_DISTURB,
  LAST_HAND,
  LAST_WALTZ,
  ONSLAUGHT,
  SOPRANO,
  THEME,
  type Track,
  WAKE_UP_CALL,
} from "./tracks.ts";

/** What is to be heard: a track, how loud from 0 to 1, and where in it to begin, in seconds. */
export type Cue = { track: Track; loudness: number; from: number };

export const Scene = { menu: 0, lobby: 1, battle: 2, result: 3, night: 4 } as const;

/** What goes on around the player. */
export type Occasion =
  | { scene: typeof Scene.menu }
  | { scene: typeof Scene.lobby; team: Team }
  | {
      scene: typeof Scene.battle;
      team: Team;
      /** Since the match began. */
      secondsPlayed: number;
      secondsLeft: number;
      /** How near the leading team is to its victory, from 0 to 1. */
      progress: number;
    }
  | { scene: typeof Scene.result; winner: Team | null }
  | { scene: typeof Scene.night; team: Team; phase: NightPhase; wave: number; omen: Omen };

/** In a battle the anthem is heard now and then, so that nobody gets tired of it, and steps can be heard. */
const SILENCE_SECONDS = 150;
/** So long before its end an anthem begins to fade. */
const LAST_SECONDS = 3;
/** From here on it does not stop any more. */
const FINALE = { secondsLeft: 100, progress: 0.85 } as const;

const LOUDNESS = {
  full: 1,
  lobby: 0.8,
  battle: 0.5,
  finale: 0.7,
  rest: 0.7,
  wave: 0.6,
  quietWave: 0.9,
  boss: 0.75,
} as const;

const BOSS_TRACKS: Readonly<Record<Boss, Track>> = {
  [ZombieKind.concierge]: CONCIERGE,
  [ZombieKind.soprano]: SOPRANO,
  [ZombieKind.foreman]: COLOSSUS,
  [ZombieKind.marshal]: LAST_HAND,
};
/** The wave in which one listens for steps. */
const QUIET_WAVE = 5;
/** From this wave on they do not only get up, they come for somebody. */
const FIRST_ONSLAUGHT = 7;

/** What to play on an occasion, or null for silence. */
export function cueFor(occasion: Occasion): Cue | null {
  switch (occasion.scene) {
    case Scene.menu:
      return { track: THEME, loudness: LOUDNESS.full, from: 0 };
    case Scene.lobby:
      return { track: ANTHEMS[occasion.team], loudness: LOUDNESS.lobby, from: 0 };
    case Scene.battle:
      return battleCue(ANTHEMS[occasion.team], occasion);
    case Scene.result:
      return occasion.winner === null
        ? { track: THEME, loudness: LOUDNESS.full, from: 0 }
        : triumph(ANTHEMS[occasion.winner]);
    case Scene.night:
      return nightCue(occasion, ANTHEMS[occasion.team]);
  }
}

function battleCue(
  track: Track,
  { secondsPlayed, secondsLeft, progress }: { secondsPlayed: number; secondsLeft: number; progress: number },
): Cue | null {
  if (secondsLeft <= FINALE.secondsLeft || progress >= FINALE.progress) {
    return { track, loudness: LOUDNESS.finale, from: 0 };
  }
  const from = Math.max(0, secondsPlayed) % (track.seconds + SILENCE_SECONDS);
  return from < track.seconds - LAST_SECONDS ? { track, loudness: LOUDNESS.battle, from } : null;
}

type NightOccasion = { phase: NightPhase; wave: number; omen: Omen };

function nightCue({ phase, wave, omen }: NightOccasion, anthem: Track): Cue | null {
  switch (phase) {
    case NightPhase.rest:
    case NightPhase.lost:
      return { track: LAST_WALTZ, loudness: LOUDNESS.rest, from: 0 };
    case NightPhase.wave:
      // Only the cock is heard, and everybody believes it.
      return omen === Omen.falseDawn ? null : waveCue(wave);
    case NightPhase.dawn:
      return triumph(anthem);
  }
}

function waveCue(wave: number): Cue {
  const boss = bossOf(wave);
  if (boss !== null) {
    return { track: BOSS_TRACKS[boss], loudness: LOUDNESS.boss, from: 0 };
  }
  if (wave === QUIET_WAVE) {
    return { track: DO_NOT_DISTURB, loudness: LOUDNESS.quietWave, from: 0 };
  }
  return { track: wave < FIRST_ONSLAUGHT ? WAKE_UP_CALL : ONSLAUGHT, loudness: LOUDNESS.wave, from: 0 };
}

function triumph(track: Track): Cue {
  return { track, loudness: LOUDNESS.full, from: track.climax };
}
