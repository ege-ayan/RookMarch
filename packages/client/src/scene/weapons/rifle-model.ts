import type { ModelBox } from "../solid/box-model.ts";
import { ironSights } from "./sights.ts";
import { type WeaponBox, WeaponPart } from "./weapon-part.ts";

const WOOD = "#6b4527";
const DARK_WOOD = "#573720";
const STEEL = "#33363a";
const DARK_STEEL = "#26292d";
const BRIGHT_STEEL = "#6b7078";

/** A rifle that loads itself. Measured from its grip, in voxels of 2 cm. */
const SELF_LOADER: readonly WeaponBox[] = [
  // Stock, from the shoulder to the grip.
  { from: [-1, -6.5, 12], to: [1, -0.5, 21], color: WOOD },
  { from: [-1.05, -6.6, 21], to: [1.05, -0.4, 21.8], color: STEEL },
  { from: [-1, -5, 6], to: [1, -0.5, 12], color: WOOD },
  { from: [-0.9, -3.6, 0], to: [0.9, -0.2, 6], color: DARK_WOOD },
  // Receiver, magazine and trigger guard.
  { from: [-1.1, -2.4, -13], to: [1.1, 0.4, 0], color: WOOD },
  { from: [-0.8, 0.4, -12], to: [0.8, 1.8, 2], color: STEEL },
  { from: [0.9, 0.9, -10], to: [1.5, 1.5, -8.6], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [-0.3, -3.8, -4], to: [0.3, -3.3, 1], color: STEEL },
  // Forestock, handguard and barrel.
  { from: [-1.1, -1.7, -32], to: [1.1, 0.5, -13], color: WOOD },
  { from: [-0.9, 0.5, -30], to: [0.9, 1.6, -12.5], color: DARK_WOOD },
  { from: [-0.45, 0.2, -43], to: [0.45, 1.1, -30], color: STEEL },
  ...ironSights(-41, 0.6),
];

export const GARAND_MODEL: readonly WeaponBox[] = [
  ...SELF_LOADER,
  // The gas cylinder under the barrel.
  { from: [-0.6, -0.9, -40], to: [0.6, 0.1, -31], color: STEEL },
];

export const GEWEHR_43_MODEL: readonly WeaponBox[] = [
  ...SELF_LOADER,
  // A magazine that sticks out, and a flat receiver of milled steel.
  { from: [-0.75, -6.4, -10], to: [0.75, -2.2, -5], color: DARK_STEEL, part: WeaponPart.magazine },
  { from: [-1.2, -0.4, -12.5], to: [1.2, 1.2, 1], color: DARK_STEEL },
  { from: [-1.15, -1.8, -28], to: [1.15, 1.7, -27], color: STEEL },
];

export const SVT_40_MODEL: readonly WeaponBox[] = [
  ...SELF_LOADER,
  { from: [-0.75, -5.8, -10.4], to: [0.75, -2.2, -5.6], color: STEEL, part: WeaponPart.magazine },
  // The front of its handguard is sheet metal with holes, and its muzzle brake is wide.
  { from: [-1, -1.2, -37], to: [1, 1.5, -32], color: STEEL },
  ...[-33.6, -35.8].map(
    (z): ModelBox => ({ from: [-1.06, -0.2, z - 0.6], to: [1.06, 0.8, z + 0.6], color: DARK_STEEL }),
  ),
  { from: [-0.8, -0.1, -46.4], to: [0.8, 1.4, -43], color: DARK_STEEL },
];
