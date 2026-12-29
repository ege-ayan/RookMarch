import type { TrackGear } from "./running-gear.ts";

/** A place on the outside of a track: how high and how far back it is, in voxels, and how the track leans there. */
export type OnTrack = { y: number; z: number; lean: number };

/** Voxels from one link of a track to the next, if they fill it without a gap. */
const SPACING = 2.3;

/** The way that the links of a track go around: backwards along the ground, and ahead above. */
export class TrackPath {
  /** How many links there are. */
  readonly links: number;
  readonly #spacing: number;
  readonly #legs: readonly { startsAt: number; length: number; start: readonly [number, number]; lean: number }[];

  constructor({ z: [front, back], top, cut }: Pick<TrackGear, "z" | "top" | "cut">) {
    const corners = [
      [0, front + cut],
      [0, back - cut],
      [cut, back],
      [top - cut, back],
      [top, back - cut],
      [top, front + cut],
      [top - cut, front],
      [cut, front],
    ] as const;
    let gone = 0;
    this.#legs = corners.map((start, index) => {
      const [y, z] = corners[(index + 1) % corners.length] ?? start;
      const length = Math.hypot(y - start[0], z - start[1]);
      const leg = { startsAt: gone, length, start, lean: Math.atan2(start[0] - y, z - start[1]) };
      gone += length;
      return leg;
    });
    this.links = Math.round(gone / SPACING);
    this.#spacing = gone / this.links;
  }

  /** Where a link is once the tank has rolled so far ahead, in voxels. */
  at(link: number, rolled: number): OnTrack {
    const whole = this.links * this.#spacing;
    const along = (((link * this.#spacing + rolled) % whole) + whole) % whole;
    const leg = this.#legs.findLast((one) => one.startsAt <= along) ?? this.#legs[0];
    if (leg === undefined) {
      return { y: 0, z: 0, lean: 0 };
    }
    const { startsAt, start, lean } = leg;
    const gone = along - startsAt;
    return { y: start[0] - Math.sin(lean) * gone, z: start[1] + Math.cos(lean) * gone, lean };
  }
}
