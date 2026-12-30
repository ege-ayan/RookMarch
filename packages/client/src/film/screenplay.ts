import { ACT_ONE } from "./act-one.ts";
import { ACT_THREE } from "./act-three.ts";
import { ACT_TWO } from "./act-two.ts";
import type { Shot } from "./shot.ts";

/**
 * How the night began. Everything in it is made while it runs: the camera, the acting and the sound are told by these
 * shots, and nothing is a recording but the music.
 */
export const SCREENPLAY: readonly Shot[] = [...ACT_ONE, ...ACT_TWO, ...ACT_THREE];

export const FILM_SECONDS = SCREENPLAY.reduce((sum, { seconds }) => sum + seconds, 0);

/** The shot that runs so many seconds after the start, and how long it has been running. Null after the last one. */
export function shotAt(seconds: number): { shot: Shot; index: number; seconds: number } | null {
  let left = seconds;
  for (const [index, shot] of SCREENPLAY.entries()) {
    if (left < shot.seconds) {
      return { shot, index, seconds: left };
    }
    left -= shot.seconds;
  }
  return null;
}
