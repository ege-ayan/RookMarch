import { MathUtils } from "three";

/** Three numbers: a place or a shift, or turns about the three axes. */
export type Spot = readonly [number, number, number];

/** Where something is at certain shares of a movement, from 0 to 1, in order. It is at rest at each of them. */
export type Track = readonly (readonly [share: number, spot: Spot])[];

export const NOWHERE: Spot = [0, 0, 0];

export function spotAt(track: Track, share: number): Spot {
  const next = track.findIndex(([at]) => at > share);
  const [, last] = track.at(-1) ?? [0, NOWHERE];
  if (next < 0) {
    return last;
  }
  const [until, to] = track[next] ?? [1, last];
  const [since, from] = track[next - 1] ?? [0, to];
  const eased = MathUtils.smoothstep(share, since, until);
  return [
    MathUtils.lerp(from[0], to[0], eased),
    MathUtils.lerp(from[1], to[1], eased),
    MathUtils.lerp(from[2], to[2], eased),
  ];
}

export function shifted([x, y, z]: Spot, by: Spot): Spot {
  return [x + by[0], y + by[1], z + by[2]];
}
