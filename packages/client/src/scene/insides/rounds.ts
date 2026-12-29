import type { Solid } from "../solid/box-model.ts";
import { tube } from "../solid/shapes.ts";
import { METAL } from "./inside.ts";
import { inRow, moved, type Piece, piece } from "./piece.ts";

/** A round from its nose at 0 to its bottom. `length` and `radius` are those of all of it. */
export type RoundSize = { length: number; radius: number; tip: string };

/** A case of brass with a neck, and what flies out of it. */
export function round({ length, radius, tip }: RoundSize): Piece[] {
  const shot = radius * 0.82;
  const solids: Solid[] = [
    tube([0, 0], [0, length * 0.16], [shot * 0.12, shot * 0.72], tip),
    tube([0, 0], [length * 0.16, length * 0.36], [shot * 0.72, shot], METAL.dark),
    tube([0, 0], [length * 0.33, length * 0.36], shot * 1.06, METAL.copper),
    tube([0, 0], [length * 0.36, length * 0.44], [shot, radius], METAL.brass),
    tube([0, 0], [length * 0.44, length * 0.96], radius, METAL.brass),
    tube([0, 0], [length * 0.96, length], radius * 1.14, METAL.copper),
  ];
  return piece(...solids);
}

/** One of paper with a brass foot, for a shotgun. */
export function shell({ length, radius, tip }: RoundSize): Piece[] {
  return piece(
    tube([0, 0], [0, length * 0.7], radius, tip),
    tube([0, 0], [length * 0.7, length * 0.95], radius * 1.05, METAL.brass),
    tube([0, 0], [length * 0.95, length], radius * 1.2, METAL.copper),
  );
}

/** Simple enough to be there by the hundred. */
export function smallRound({ length, radius, tip }: RoundSize): Piece[] {
  return piece(
    tube([0, 0], [0, length * 0.3], [radius * 0.2, radius * 0.7], tip),
    tube([0, 0], [length * 0.3, length], radius, METAL.brass),
  );
}

type Corner = readonly [x: number, y: number, z: number];

/** As many rounds as fit in a box, all of them looking ahead. */
export function filled(from: Corner, to: Corner, size: RoundSize): Piece[] {
  const pitch = size.radius * 2.25;
  const [across, up, along] = [pitch, pitch, size.length * 1.08].map((step, axis) => {
    const room = (to[axis] ?? 0) - (from[axis] ?? 0);
    const count = Math.max(1, Math.floor(room / step));
    return { step, count, first: (from[axis] ?? 0) + (room - step * count) / 2 };
  });
  if (across === undefined || up === undefined || along === undefined) {
    return [];
  }
  const first = moved([across.first + pitch / 2, up.first + pitch / 2, along.first], smallRound(size));
  const row = inRow(across.count, [across.step, 0, 0], first);
  return inRow(along.count, [0, 0, along.step], inRow(up.count, [0, up.step, 0], row));
}
