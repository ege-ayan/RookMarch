import type { ModelBox } from "../solid/box-model.ts";
import { Thing } from "./move.ts";

const BRASS = "#c09a48";
const COPPER = "#a8673c";
const STEEL = "#6b7078";
const PAPER = "#a3392e";

/** A round that points ahead. */
function round(x: number, y: number): ModelBox[] {
  return [
    { from: [x - 0.3, y - 0.3, -1.4], to: [x + 0.3, y + 0.3, 1.6], color: BRASS },
    { from: [x - 0.2, y - 0.2, -2.6], to: [x + 0.2, y + 0.2, -1.4], color: COPPER },
  ];
}

function shell(x: number): ModelBox[] {
  return [
    { from: [x - 0.5, -0.5, -1.7], to: [x + 0.5, 0.5, 1], color: PAPER },
    { from: [x - 0.55, -0.55, 1], to: [x + 0.55, 0.55, 1.7], color: BRASS },
  ];
}

const CLIP: ModelBox = { from: [-0.45, -2, 1.2], to: [0.45, 2, 1.8], color: STEEL };

/** In voxels from the middle of each. */
export const THING_MODELS: Readonly<Record<Thing, readonly ModelBox[]>> = {
  [Thing.clip]: [CLIP, ...[-1.5, -0.75, 0, 0.75, 1.5].flatMap((y) => round(0, y))],
  [Thing.emptyClip]: [CLIP, { from: [-0.45, -2, 0.2], to: [0.45, -1.7, 1.2], color: STEEL }],
  [Thing.round]: round(0, 0),
  [Thing.shell]: shell(0),
  [Thing.shells]: [...shell(-0.65), ...shell(0.65)],
  [Thing.emptyShells]: [...shell(-0.8), ...shell(0.8)],
  [Thing.rocket]: [
    { from: [-1.3, -1.3, -9], to: [1.3, 1.3, -2], color: "#4c5230" },
    { from: [-0.7, -0.7, -11.5], to: [0.7, 0.7, -9], color: "#5a603a" },
    { from: [-0.7, -0.7, -2], to: [0.7, 0.7, 7], color: "#4c5230" },
    { from: [-1.5, -0.2, 5], to: [1.5, 0.2, 9], color: STEEL },
    { from: [-0.2, -1.5, 5], to: [0.2, 1.5, 9], color: STEEL },
  ],
};
