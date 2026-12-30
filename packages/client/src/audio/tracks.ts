import { Team } from "@rookmarch/shared/team";

import alliesUrl from "./music/allies.mp3";
import axisUrl from "./music/axis.mp3";
import colossusUrl from "./music/colossus.mp3";
import cominternUrl from "./music/comintern.mp3";
import conciergeUrl from "./music/concierge.mp3";
import doNotDisturbUrl from "./music/do-not-disturb.mp3";
import lastHandUrl from "./music/last-hand.mp3";
import lastWaltzUrl from "./music/last-waltz.mp3";
import foxtrotUrl from "./music/new-year-foxtrot.mp3";
import onslaughtUrl from "./music/onslaught.mp3";
import rookmarchUrl from "./music/rookmarch.mp3";
import sopranoUrl from "./music/soprano.mp3";
import wakeUpCallUrl from "./music/wake-up-call.mp3";

/** Each file holds the end of its piece once more before the start, and the start after the end, in seconds. */
export const MARGIN_SECONDS = 0.1;

/** A piece from `packages/tools/src/music`, which can be repeated without a gap. */
export type Track = {
  url: string;
  /** Without the margins. */
  seconds: number;
  /** Where it is at its greatest, in seconds from its start. */
  climax: number;
};

type Bars = {
  all: number;
  /** Those before the climax. */
  before: number;
  beats?: number;
};

function track(url: string, beatsPerMinute: number, { all, before, beats = 4 }: Bars): Track {
  const secondsPerBar = (beats * 60) / beatsPerMinute;
  return { url, seconds: all * secondsPerBar, climax: before * secondsPerBar };
}

/** For the menu. */
export const THEME = track(rookmarchUrl, 140, { all: 48, before: 36 });
/** Between the waves of a night. */
export const LAST_WALTZ = track(lastWaltzUrl, 102, { all: 48, before: 32, beats: 3 });
/** For the waves of a night. */
export const WAKE_UP_CALL = track(wakeUpCallUrl, 178, { all: 56, before: 12 });
export const ONSLAUGHT = track(onslaughtUrl, 188, { all: 60, before: 12 });
/** For a wave in which hardly anybody comes. */
export const DO_NOT_DISTURB = track(doNotDisturbUrl, 60, { all: 24, before: 12 });
/** For the bosses. */
export const CONCIERGE = track(conciergeUrl, 138, { all: 48, before: 40 });
export const SOPRANO = track(sopranoUrl, 176, { all: 72, before: 35, beats: 3 });
export const COLOSSUS = track(colossusUrl, 88, { all: 32, before: 16 });
export const LAST_HAND = track(lastHandUrl, 168, { all: 64, before: 48 });
/** What the gramophone plays in the film. */
export const FOXTROT = track(foxtrotUrl, 116, { all: 32, before: 16 });

export const ANTHEMS: Readonly<Record<Team, Track>> = {
  [Team.allies]: track(alliesUrl, 164, { all: 48, before: 36 }),
  [Team.axis]: track(axisUrl, 104, { all: 36, before: 12 }),
  [Team.comintern]: track(cominternUrl, 144, { all: 48, before: 24 }),
};

export const TRACKS: readonly Track[] = [
  THEME,
  ...[LAST_WALTZ, WAKE_UP_CALL, ONSLAUGHT, DO_NOT_DISTURB],
  ...[CONCIERGE, SOPRANO, COLOSSUS, LAST_HAND, FOXTROT],
  ...Object.values(ANTHEMS),
];
