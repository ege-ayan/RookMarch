import type { ModelBox } from "../solid/box-model.ts";
import { SIGHT_HEIGHT } from "./rifle-model.ts";

const WOOD = "#7a4a28";
const STEEL = "#2f3236";
const BRIGHT_STEEL = "#6b7078";

/** Short, with its magazine in front of the trigger. Measured from its grip, in voxels of 2 cm. */
export const SUBMACHINE_GUN_MODEL: readonly ModelBox[] = [
  // Stock and grip.
  { from: [-0.9, -5.4, 9], to: [0.9, -0.6, 16], color: WOOD },
  { from: [-0.9, -3.4, 3], to: [0.9, -0.4, 9], color: WOOD },
  { from: [-0.8, -4.4, -0.6], to: [0.8, -0.8, 1.6], color: WOOD },
  // Receiver, with the bolt on its side.
  { from: [-1, -1, -13], to: [1, 1.9, 3], color: STEEL },
  { from: [1, 0.7, -8], to: [1.7, 1.3, -7], color: BRIGHT_STEEL },
  { from: [-0.3, -2.4, -4], to: [0.3, -2, -0.6], color: STEEL },
  // The magazine.
  { from: [-0.6, -9.5, -8.6], to: [0.6, -1, -5.2], color: BRIGHT_STEEL },
  // Forestock and barrel with its cooling rings.
  { from: [-1, -1.6, -20], to: [1, -0.1, -13], color: WOOD },
  { from: [-0.6, 0, -25], to: [0.6, 1.2, -13], color: STEEL },
  ...[-14.5, -16.5, -18.5, -20.5].map(
    (z): ModelBox => ({ from: [-0.9, -0.1, z], to: [0.9, 1.5, z + 1], color: STEEL }),
  ),
  { from: [-0.9, -0.2, -27], to: [0.9, 1.4, -25], color: STEEL },
  // Front sight, and a rear sight with a notch.
  { from: [-0.18, 1.4, -26.4], to: [0.18, SIGHT_HEIGHT, -26], color: BRIGHT_STEEL },
  { from: [-0.6, 1.9, 1], to: [0.6, 2.9, 1.8], color: STEEL },
  { from: [-0.6, 2.9, 1.2], to: [-0.27, SIGHT_HEIGHT, 1.6], color: STEEL },
  { from: [0.27, 2.9, 1.2], to: [0.6, SIGHT_HEIGHT, 1.6], color: STEEL },
];
