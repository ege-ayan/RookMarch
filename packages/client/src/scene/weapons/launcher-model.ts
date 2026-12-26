import type { ModelBox } from "../solid/box-model.ts";

/**
 * Where the eye looks along the sights, to the left of the tube and over it, in voxels of 2 cm. Any
 * lower, and the tube would hide a third of the view.
 */
export const LAUNCHER_SIGHT = { aside: 5, up: 6 } as const;

const TUBE = "#4b5130";
const DARK = "#363b24";
const STEEL = "#33363a";
const WOOD = "#6b4527";

/** A tube that rests on the right shoulder. Measured from its grip, in voxels of 2 cm. */
export const BAZOOKA_MODEL: readonly ModelBox[] = [
  { from: [-2, 1, -36], to: [2, 5, 30], color: TUBE },
  { from: [-2.6, 0.4, -37], to: [2.6, 5.6, -34], color: DARK },
  { from: [-2.6, 0.4, 28], to: [2.6, 5.6, 31], color: DARK },
  { from: [-2.2, 0.8, -8], to: [2.2, 5.2, -5], color: DARK },
  { from: [-1.6, 1.4, -37.2], to: [1.6, 4.6, -36.9], color: "#14150f" },
  // Grip, shoulder rest and the box with the batteries.
  { from: [-0.7, -4, -1.2], to: [0.7, 1, 1.2], color: WOOD },
  { from: [-0.8, -6, 11], to: [0.8, 1, 15], color: WOOD },
  { from: [-1, -1, 4], to: [1, 1, 9], color: STEEL },
  // Sights on the left, a frame in front and a notch behind.
  { from: [-5, 4.4, -26], to: [-2, 4.8, -25], color: STEEL },
  { from: [-5.2, 4.6, -26], to: [-4.8, 5.8, -25.6], color: STEEL },
  { from: [-5.6, 4.2, -8], to: [-2, 4.6, -7], color: STEEL },
];

const STEEL_TUBE = "#5d5a48";
const DARK_TUBE = "#45432f";

/** Wider and longer, with a shield against its own flame. */
export const PANZERSCHRECK_MODEL: readonly ModelBox[] = [
  { from: [-2.4, 0.6, -40], to: [2.4, 5.4, 36], color: STEEL_TUBE },
  { from: [-3, 0, -41], to: [3, 6, -38], color: DARK_TUBE },
  { from: [-3, 0, 34], to: [3, 6, 37], color: DARK_TUBE },
  { from: [-1.9, 1.1, -41.2], to: [1.9, 4.9, -40.9], color: "#14150f" },
  // The shield reaches down to the left of the tube, with a window to look through.
  { from: [-4.4, -4, -12.4], to: [4.4, 0.6, -11.8], color: DARK_TUBE },
  { from: [-8.4, -4, -12.4], to: [-6.4, 9.6, -11.8], color: DARK_TUBE },
  { from: [-6.4, -4, -12.4], to: [-2.4, 3.8, -11.8], color: DARK_TUBE },
  { from: [-6.4, 8.2, -12.4], to: [4.4, 9.6, -11.8], color: DARK_TUBE },
  { from: [2.4, 0.6, -12.4], to: [4.4, 8.2, -11.8], color: DARK_TUBE },
  { from: [-0.7, -4, -1.2], to: [0.7, 0.8, 1.2], color: STEEL },
  { from: [-0.9, -5.6, 11], to: [0.9, 0.8, 15], color: STEEL },
  { from: [-0.4, -2.6, -16], to: [0.4, 0.8, -13], color: STEEL },
  { from: [-5.2, 4.4, -28], to: [-2.2, 4.8, -27], color: STEEL },
  { from: [-5.2, 4.6, -28], to: [-4.8, 5.8, -27.6], color: STEEL },
];
