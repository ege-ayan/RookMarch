import { Team } from "@rookmarch/shared/team";

import alliesUrl from "./music/allies.mp3";
import axisUrl from "./music/axis.mp3";
import colossusUrl from "./music/colossus.mp3";
import cominternUrl from "./music/comintern.mp3";
import graveyardUrl from "./music/graveyard.mp3";
import onslaughtUrl from "./music/onslaught.mp3";
import rookmarchUrl from "./music/rookmarch.mp3";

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

function track(url: string, beatsPerMinute: number, bars: { all: number; before: number }): Track {
  const secondsPerBar = (4 * 60) / beatsPerMinute;
  return { url, seconds: bars.all * secondsPerBar, climax: bars.before * secondsPerBar };
}

/** For the menu. */
export const THEME = track(rookmarchUrl, 140, { all: 48, before: 36 });
/** Between the waves of a night. */
export const GRAVEYARD = track(graveyardUrl, 76, { all: 24, before: 0 });
export const ONSLAUGHT = track(onslaughtUrl, 188, { all: 60, before: 12 });
/** For a boss. */
export const COLOSSUS = track(colossusUrl, 88, { all: 32, before: 16 });

export const ANTHEMS: Readonly<Record<Team, Track>> = {
  [Team.allies]: track(alliesUrl, 164, { all: 48, before: 36 }),
  [Team.axis]: track(axisUrl, 104, { all: 36, before: 12 }),
  [Team.comintern]: track(cominternUrl, 144, { all: 48, before: 24 }),
};

export const TRACKS: readonly Track[] = [THEME, GRAVEYARD, ONSLAUGHT, COLOSSUS, ...Object.values(ANTHEMS)];
