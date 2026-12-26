import type { ModelBox } from "../solid/box-model.ts";
import { SIGHT_HEIGHT } from "./rifle-model.ts";

const WOOD = "#5e3b20";
const STEEL = "#2c2f32";
const BRIGHT_STEEL = "#5d6268";

/** Long and heavy, with a folded bipod. Measured from its grip, in voxels of 2 cm. */
export const LIGHT_MACHINE_GUN_MODEL: readonly ModelBox[] = [
  // Stock and grip.
  { from: [-1.1, -6, 11], to: [1.1, -0.4, 21], color: WOOD },
  { from: [-1, -4, 4], to: [1, -0.4, 11], color: WOOD },
  { from: [-0.8, -5, -0.4], to: [0.8, -1, 2.2], color: WOOD },
  // A deep receiver over the magazine.
  { from: [-1.3, -2.4, -15], to: [1.3, 1.8, 4], color: STEEL },
  { from: [-1.8, 0.2, -11], to: [-1.3, 0.9, -9.6], color: BRIGHT_STEEL },
  { from: [-0.8, -8.4, -12], to: [0.8, -2.4, -7], color: BRIGHT_STEEL },
  // Forestock, gas tube and barrel.
  { from: [-1.5, -2.2, -27], to: [1.5, 0.9, -15], color: WOOD },
  { from: [-0.5, -1.5, -38], to: [0.5, -0.6, -27], color: STEEL },
  { from: [-0.6, 0, -44], to: [0.6, 1.2, -27], color: STEEL },
  { from: [-0.9, -0.2, -47], to: [0.9, 1.4, -44], color: BRIGHT_STEEL },
  // The bipod, folded back along the barrel.
  { from: [-1.7, -1.3, -43], to: [-1.1, -0.7, -28], color: STEEL },
  { from: [1.1, -1.3, -43], to: [1.7, -0.7, -28], color: STEEL },
  { from: [-1.7, -1.4, -43.6], to: [1.7, 0, -42.6], color: STEEL },
  // Front sight, and a rear sight with a notch.
  { from: [-0.18, 1.2, -42], to: [0.18, SIGHT_HEIGHT, -41.6], color: BRIGHT_STEEL },
  { from: [-0.6, 1.8, 1.4], to: [0.6, 2.9, 2.2], color: STEEL },
  { from: [-0.6, 2.9, 1.6], to: [-0.27, SIGHT_HEIGHT, 2], color: STEEL },
  { from: [0.27, 2.9, 1.6], to: [0.6, SIGHT_HEIGHT, 2], color: STEEL },
];
