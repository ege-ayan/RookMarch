import { ironSights } from "./sights.ts";
import { type WeaponBox, WeaponPart } from "./weapon-part.ts";

const WOOD = "#8f5c2e";
const STEEL = "#34373b";
const DARK = "#24272b";
const BRIGHT_STEEL = "#6b7078";

/** Longer than its bearer is tall. Measured from its grip, in voxels of 2 cm. */
export const PTRS_MODEL: readonly WeaponBox[] = [
  // A short stock with a pad, a cheek rest and the grip.
  { from: [-1, -4.6, 9], to: [1, -0.4, 18], color: WOOD },
  { from: [-1.2, -5.2, 18], to: [1.2, 0.2, 20], color: "#4a3a2a" },
  { from: [-0.8, -5, -0.4], to: [0.8, -1, 2], color: WOOD },
  // The receiver, with five rounds in a box below it.
  { from: [-1.4, -1.6, -20], to: [1.4, 1.5, 9], color: STEEL },
  { from: [1.4, 0.2, -5], to: [2.8, 0.9, -4], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [-1, -6, -17], to: [1, -1.6, -8.6], color: DARK, part: WeaponPart.magazine },
  { from: [-0.3, -3.4, -4], to: [0.3, -3, 0], color: STEEL },
  { from: [-1.4, -2.8, -28], to: [1.4, 0.6, -20], color: WOOD },
  // The handle to carry it by lies along its left side.
  { from: [-2.4, -0.4, -16], to: [-1.4, 0.4, -10], color: WOOD },
  // The barrel over its gas tube, and the brake at its end.
  { from: [-0.7, -0.4, -62], to: [0.7, 1.1, -20], color: STEEL },
  { from: [-0.4, -1.4, -46], to: [0.4, -0.5, -28], color: DARK },
  { from: [-1.5, -0.9, -66], to: [1.5, 1.5, -62], color: DARK },
  // The bipod is folded back.
  { from: [-1.7, -1.6, -50], to: [-1.1, -1, -30], color: DARK },
  { from: [1.1, -1.6, -50], to: [1.7, -1, -30], color: DARK },
  { from: [-1.7, -1.7, -50.6], to: [1.7, 0, -49.6], color: DARK },
  ...ironSights(-58, -3, 1),
];
