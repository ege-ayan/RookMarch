import type { Solid } from "../solid/box-model.ts";
import { box, ribs } from "../solid/shapes.ts";

export const BOMB_VOXEL_METRES = 0.1;
/** In metres. It is as fat as a bomb can be, so that it rolls almost like a ball. */
export const BOMB_SIZE = { radius: 1.45, halfLength: 1.8 } as const;

const STEEL = "#8d9692";
const DARK = "#4c534f";
const BAND = "#e6b52c";
const NOSE = "#c23b2a";
const BRASS = "#c9a24e";

const ROUND = 0.586;

/** A slice of it, so many voxels behind its middle. */
function slice(z: number, radius: number): Parameters<typeof ribs>[0][number] {
  return { z, half: radius, y: [-radius, radius], cut: radius * ROUND };
}

/** A fin that stands out to one side, and the same on all four. */
function fins(): Solid[] {
  const [from, to] = [7, 17.5];
  const [inner, outer, half] = [4, 13, 0.6];
  return [
    box([-half, inner, from], [half, outer, to], DARK),
    box([-half, -outer, from], [half, -inner, to], DARK),
    box([inner, -half, from], [outer, half, to], DARK),
    box([-outer, -half, from], [-inner, half, to], DARK),
  ];
}

/** The nose points ahead. */
export const BOMB_MODEL: readonly Solid[] = [
  ribs([slice(-18, 1.6), slice(-16.5, 2.2)], BRASS),
  ribs([slice(-16.5, 4), slice(-14, 8.4), slice(-11, 11.6)], NOSE),
  ribs([slice(-11, 11.6), slice(-7, 13.7)], STEEL),
  ribs([slice(-7, 13.9), slice(-4, 14.6)], BAND),
  ribs([slice(-4, 14.5), slice(3, 14.5)], STEEL),
  ribs([slice(3, 14.6), slice(5, 14.2)], BAND),
  ribs([slice(5, 14), slice(10, 10.5), slice(14, 6.5), slice(17, 3.5)], STEEL),
  ...fins(),
  // A lug on top to hang it up by, and a weld along its belly.
  box([-1, 13.8, -1.5], [1, 15.4, 1.5], DARK),
  box([-0.6, -14.8, -4], [0.6, -14, 3], DARK),
];
