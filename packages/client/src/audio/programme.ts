import { NightPhase } from "@rookmarch/shared/night/night-state";
import type { Team } from "@rookmarch/shared/team";

import { ANTHEMS, COLOSSUS, GRAVEYARD, ONSLAUGHT, THEME, type Track } from "./tracks.ts";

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
  | { scene: typeof Scene.night; team: Team; phase: NightPhase; hasBoss: boolean };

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
  graveyard: 0.9,
  onslaught: 0.6,
  colossus: 0.75,
} as const;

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

function nightCue({ phase, hasBoss }: { phase: NightPhase; hasBoss: boolean }, anthem: Track): Cue {
  switch (phase) {
    case NightPhase.rest:
    case NightPhase.lost:
      return { track: GRAVEYARD, loudness: LOUDNESS.graveyard, from: 0 };
    case NightPhase.wave:
      return hasBoss
        ? { track: COLOSSUS, loudness: LOUDNESS.colossus, from: 0 }
        : { track: ONSLAUGHT, loudness: LOUDNESS.onslaught, from: 0 };
    case NightPhase.dawn:
      return triumph(anthem);
  }
}

function triumph(track: Track): Cue {
  return { track, loudness: LOUDNESS.full, from: track.climax };
}
