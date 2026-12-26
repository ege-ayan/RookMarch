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
export const LAUNCHER_MODEL: readonly ModelBox[] = [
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
