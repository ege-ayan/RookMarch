import { Boon } from "@rookmarch/shared/night/boons";

import type { ModelBox } from "../solid/box-model.ts";

/** What floats over the ground until somebody takes it. In voxels of 4 cm around its middle. */

const GOLD = "#ffd94a";
const BRASS = "#c79a3e";
const STEEL = "#a9b2b5";
const DARK = "#33383c";

type Corner = readonly [number, number, number];

function box(from: Corner, to: Corner, color: string): ModelBox {
  return { from, to, color };
}

function cartridge(x: number): ModelBox[] {
  return [
    box([x - 1.2, -5, -1.2], [x + 1.2, 1.6, 1.2], BRASS),
    box([x - 0.9, 1.6, -0.9], [x + 0.9, 4, 0.9], "#b0643c"),
    box([x - 0.5, 4, -0.5], [x + 0.5, 5.4, 0.5], "#b0643c"),
  ];
}

export const GIFT_MODELS: Readonly<Record<Boon, readonly ModelBox[]>> = {
  [Boon.fullLoad]: [...cartridge(-3.4), ...cartridge(0), ...cartridge(3.4), box([-5, -2.6, -1.5], [5, -1, 1.5], DARK)],
  [Boon.sureShot]: [
    box([-4, -1, -3], [4, 5, 3], "#e6dfc4"),
    box([-2.6, -4, -2.4], [2.6, -1, 2.4], "#e6dfc4"),
    box([-3, 0.6, -3.4], [-0.8, 3, -2.8], "#14120e"),
    box([0.8, 0.6, -3.4], [3, 3, -2.8], "#14120e"),
    box([-0.5, -1, -3.3], [0.5, 0.4, -2.8], "#14120e"),
    ...[-1.8, -0.4, 1].map((x) => box([x, -4, -2.7], [x + 0.6, -2, -2.3], "#14120e")),
  ],
  [Boon.doublePay]: [
    box([-4.6, -3, -0.8], [1, 3, 0.8], GOLD),
    box([-3.6, -4, -0.8], [0, 4, 0.8], GOLD),
    box([-1, -3, -2.6], [4.6, 3, -1], GOLD),
    box([0, -4, -2.6], [3.6, 4, -1], GOLD),
    box([1.2, -2.4, -2.9], [2.4, 2.4, -2.5], "#8a6a1e"),
  ],
  [Boon.quiet]: [
    box([-3, -3.6, -3], [3, 1, 3], BRASS),
    box([-3.8, -4.6, -3.8], [3.8, -3.4, 3.8], BRASS),
    box([-2, 1, -2], [2, 3.4, 2], BRASS),
    box([-0.6, 3.4, -0.6], [0.6, 5, 0.6], DARK),
    box([-0.7, -5.8, -0.7], [0.7, -4.6, 0.7], DARK),
  ],
  [Boon.goodAsNew]: [
    box([-0.8, -6, -0.8], [0.8, 2, 0.8], "#8a6a40"),
    box([-4, 2, -1.6], [4, 5, 1.6], STEEL),
    box([-5, 2.6, -1.2], [-4, 4.4, 1.2], STEEL),
    box([4, 3, -0.6], [6, 4, 0.6], STEEL),
  ],
  [Boon.ironSkin]: [
    box([-4, -1, -1], [4, 5, 1], "#7fb8ff"),
    box([-3, -3.4, -1], [3, -1, 1], "#7fb8ff"),
    box([-1.4, -5.4, -1], [1.4, -3.4, 1], "#7fb8ff"),
    box([-3, 2.6, -1.4], [3, 4, -0.9], "#e8f0ff"),
    box([-1.2, -1.6, -1.5], [1.2, 1, -0.9], "#e8f0ff"),
  ],
  [Boon.coldSnap]: [
    box([-0.6, -5.4, -0.6], [0.6, 5.4, 0.6], "#c9ecf6"),
    box([-5.4, -0.6, -0.6], [5.4, 0.6, 0.6], "#c9ecf6"),
    box([-3.6, -3.6, -0.5], [-2, -2, 0.5], "#8fbccb"),
    box([2, 2, -0.5], [3.6, 3.6, 0.5], "#8fbccb"),
    box([-3.6, 2, -0.5], [-2, 3.6, 0.5], "#8fbccb"),
    box([2, -3.6, -0.5], [3.6, -2, 0.5], "#8fbccb"),
    box([-1.6, -1.6, -1.6], [1.6, 1.6, 1.6], "#e9f6fa"),
  ],
  [Boon.payday]: [
    box([-3.6, -4.6, -3], [3.6, 1.6, 3], "#a8864a"),
    box([-2, 1.6, -1.8], [2, 3, 1.8], "#6b4527"),
    box([-3, 3, -2.4], [3, 5, 2.4], "#a8864a"),
    box([-1.6, -3, -3.4], [1.6, 0.4, -2.9], GOLD),
  ],
};
