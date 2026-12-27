import type { Track } from "./track.ts";

/** What a hand brings along, or what flies out of a weapon. */
export const Thing = { clip: 0, emptyClip: 1, round: 2, shell: 3, shells: 4, emptyShells: 5, rocket: 6 } as const;
export type Thing = (typeof Thing)[keyof typeof Thing];

/** Something that is seen during some shares of a movement, on its way along a track. */
export type Passing = { thing: Thing; path: Track; during: readonly (readonly [from: number, to: number])[] };

/**
 * A movement of both hands and all parts of a weapon, from 0 to 1. Places are in voxels from the grip of the
 * weapon, and are left out for what stays where it belongs.
 */
export type Move = {
  /** How the whole weapon is moved, in metres, and turned: its muzzle up, to the left, and its top to the left. */
  shift: Track;
  turn: Track;
  left?: Track;
  right?: Track;
  magazine?: Track;
  bolt?: Track;
  /** Turns of what is hinged. */
  hinged?: Track;
  things?: readonly Passing[];
  /** When something clicks into place. */
  clicks: readonly number[];
};
