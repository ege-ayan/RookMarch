/** A side of the world, clockwise. The dead come from some of them in each push. */
export const Bearing = {
  north: 0,
  northEast: 1,
  east: 2,
  southEast: 3,
  south: 4,
  southWest: 5,
  west: 6,
  northWest: 7,
} as const;
export type Bearing = (typeof Bearing)[keyof typeof Bearing];

export const BEARINGS: readonly Bearing[] = Object.values(Bearing);

/** The side on which something lies that is so far to the east and to the south. */
export function bearingOf(x: number, z: number): Bearing {
  const turns = Math.atan2(x, -z) / (Math.PI * 2);
  return BEARINGS[(Math.round(turns * BEARINGS.length) + BEARINGS.length) % BEARINGS.length] ?? Bearing.north;
}

/** In radians, clockwise from the north. Add `aside` to stray from it. */
export function wayTowards(bearing: Bearing, aside = 0): readonly [x: number, z: number] {
  const turn = (bearing / BEARINGS.length) * Math.PI * 2 + aside;
  return [Math.sin(turn), -Math.cos(turn)];
}
