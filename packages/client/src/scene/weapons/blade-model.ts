import type { ModelBox } from "../solid/box-model.ts";

const WOOD = "#76502e";
const STEEL = "#4b5150";
const EDGE = "#a3aaad";

/** A folding spade whose edges are ground. Measured from where it is gripped, in voxels of 2 cm. */
export const SPADE_MODEL: readonly ModelBox[] = [
  { from: [-0.6, -5, -0.6], to: [0.6, 14, 0.6], color: WOOD },
  { from: [-0.9, 12, -0.9], to: [0.9, 16, 0.9], color: STEEL },
  { from: [-3.6, 15, -0.3], to: [3.6, 23, 0.3], color: STEEL },
  { from: [-2.6, 23, -0.3], to: [2.6, 25.4, 0.3], color: STEEL },
  { from: [-1.2, 25.4, -0.25], to: [1.2, 27, 0.25], color: EDGE },
  { from: [-4, 15.4, -0.2], to: [-3.6, 23, 0.2], color: EDGE },
  { from: [3.6, 15.4, -0.2], to: [4, 23, 0.2], color: EDGE },
];

/** A trench knife, held with its point up. */
export const KNIFE_MODEL: readonly ModelBox[] = [
  { from: [-0.6, -3.4, -0.7], to: [0.6, 2.4, 0.7], color: "#3f2c1c" },
  { from: [-0.7, -3.8, -0.8], to: [0.7, -3.2, 0.8], color: STEEL },
  { from: [-0.5, 2.4, -1.7], to: [0.5, 3, 1.7], color: STEEL },
  { from: [-0.22, 3, -0.8], to: [0.22, 11, 0.8], color: EDGE },
  { from: [-0.22, 11, -0.5], to: [0.22, 12.6, 0.5], color: EDGE },
  { from: [-0.22, 12.6, -0.2], to: [0.22, 13.4, 0.2], color: EDGE },
];
