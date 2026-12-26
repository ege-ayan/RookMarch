import type { ModelBox } from "../solid/box-model.ts";

export const RIFLE_VOXEL_METRES = 0.02;

/** Heights and places in voxels from the grip. The sights line up `SIGHT_HEIGHT` above it. */
export const SIGHT_HEIGHT = 3.7;
export const MUZZLE = { height: 0.7, ahead: 43 } as const;

const WOOD = "#6b4527";
const DARK_WOOD = "#573720";
const STEEL = "#33363a";
const BRIGHT_STEEL = "#6b7078";

export const RIFLE_MODEL: readonly ModelBox[] = [
  // Stock, from the shoulder to the grip.
  { from: [-1, -6.5, 12], to: [1, -0.5, 21], color: WOOD },
  { from: [-1.05, -6.6, 21], to: [1.05, -0.4, 21.8], color: STEEL },
  { from: [-1, -5, 6], to: [1, -0.5, 12], color: WOOD },
  { from: [-0.9, -3.6, 0], to: [0.9, -0.2, 6], color: DARK_WOOD },
  // Receiver, magazine and trigger guard.
  { from: [-1.1, -2.4, -13], to: [1.1, 0.4, 0], color: WOOD },
  { from: [-0.8, 0.4, -12], to: [0.8, 1.8, 2], color: STEEL },
  { from: [0.9, 0.9, -10], to: [1.5, 1.5, -8.6], color: BRIGHT_STEEL },
  { from: [-0.3, -3.8, -4], to: [0.3, -3.3, 1], color: STEEL },
  // Forestock, handguard and barrel.
  { from: [-1.1, -1.7, -32], to: [1.1, 0.5, -13], color: WOOD },
  { from: [-0.9, 0.5, -30], to: [0.9, 1.6, -12.5], color: DARK_WOOD },
  { from: [-0.45, 0.2, -43], to: [0.45, 1.1, -30], color: STEEL },
  // Front sight: a post between two ears.
  { from: [-0.6, 1.1, -41.4], to: [0.6, 1.8, -40], color: STEEL },
  { from: [-0.18, 1.8, -41], to: [0.18, SIGHT_HEIGHT, -40.6], color: BRIGHT_STEEL },
  { from: [-0.75, 1.8, -41], to: [-0.5, 4, -40.6], color: STEEL },
  { from: [0.5, 1.8, -41], to: [0.75, 4, -40.6], color: STEEL },
  // Rear sight: a notch.
  { from: [-0.5, 2, 0.4], to: [0.5, 2.9, 1.2], color: STEEL },
  { from: [-0.5, 2.9, 0.6], to: [-0.27, SIGHT_HEIGHT, 1], color: STEEL },
  { from: [0.27, 2.9, 0.6], to: [0.5, SIGHT_HEIGHT, 1], color: STEEL },
];
