import type { ModelBox } from "../solid/box-model.ts";
import { SIGHT_HEIGHT } from "./sights.ts";
import { asPart, type WeaponBox, WeaponPart } from "./weapon-part.ts";

const STEEL = "#33363a";
const DARK = "#22252a";
const BRASS = "#b08a3c";

/** A bead in front and a groove behind it: all that a shotgun has to aim with. */
function beadSight(front: number, rear: number, top: number): ModelBox[] {
  return [
    { from: [-0.22, top, front], to: [0.22, SIGHT_HEIGHT, front + 0.5], color: BRASS },
    { from: [-0.7, top, rear], to: [-0.3, SIGHT_HEIGHT - 0.2, rear + 0.8], color: DARK },
    { from: [0.3, top, rear], to: [0.7, SIGHT_HEIGHT - 0.2, rear + 0.8], color: DARK },
  ];
}

const STOCK = "#6e4424";

/** Pumped by hand, with a jacket over its barrel. Measured from its grip, in voxels of 2 cm. */
export const TRENCH_GUN_MODEL: readonly WeaponBox[] = [
  { from: [-1, -6, 11], to: [1, -0.6, 20], color: STOCK },
  { from: [-1, -4.4, 4], to: [1, -0.5, 11], color: STOCK },
  { from: [-0.8, -4, 0], to: [0.8, -0.4, 4], color: STOCK },
  { from: [-1.1, -1.8, -10], to: [1.1, 1.7, 2], color: STEEL },
  { from: [1.08, 0, -7], to: [1.16, 1.2, -3], color: DARK },
  { from: [-0.3, -3.2, -4], to: [0.3, -2.8, 0], color: STEEL },
  // The barrel with its jacket, over the tube that holds the shells.
  { from: [-0.6, 0.4, -34], to: [0.6, 1.6, -10], color: STEEL },
  { from: [-0.9, 1.5, -31], to: [0.9, 2.2, -12], color: DARK },
  { from: [-0.6, -1.2, -28], to: [0.6, 0, -10], color: DARK },
  { from: [-1.2, -2, -24], to: [1.2, 0.3, -15], color: STOCK, part: WeaponPart.bolt },
  ...[-17, -19, -21, -23].map(
    (z): WeaponBox => ({
      from: [-1.26, -2.06, z],
      to: [1.26, 0.3, z + 0.6],
      color: "#4c2e18",
      part: WeaponPart.bolt,
    }),
  ),
  { from: [-1, -1.6, -32], to: [1, 0.4, -29.6], color: STEEL },
  ...beadSight(-33.4, -10, 1.6),
];

/** Two barrels side by side over a third, and a fine stock: a hunter's gun. */
export const DRILLING_MODEL: readonly WeaponBox[] = [
  { from: [-0.95, -5.6, 10], to: [0.95, -0.6, 19], color: "#80502a" },
  { from: [-0.9, -4, 3], to: [0.9, -0.4, 10], color: "#80502a" },
  { from: [-0.7, -3.4, 0], to: [0.7, -0.4, 3], color: "#80502a" },
  { from: [-1.3, -1.8, -9], to: [1.3, 1.6, 1], color: "#8d8f8c" },
  { from: [-1.34, -1.2, -7], to: [1.34, 0.6, -2], color: "#a4a69f" },
  { from: [-0.3, -3, -4], to: [0.3, -2.6, 0], color: STEEL },
  ...asPart(WeaponPart.hinged, [
    { from: [-1.3, 0, -33], to: [-0.05, 1.3, -9], color: STEEL },
    { from: [0.05, 0, -33], to: [1.3, 1.3, -9], color: STEEL },
    { from: [-0.5, -1.1, -33], to: [0.5, 0, -9], color: DARK },
    { from: [-0.3, 1.1, -33], to: [0.3, 1.7, -9], color: STEEL },
    { from: [-1.2, -1.8, -21], to: [1.2, 0, -9], color: "#80502a" },
    ...beadSight(-32.4, -8, 1.6),
  ]),
];

/** Two barrels side by side, and nothing that could break. */
export const TOZ_B_MODEL: readonly WeaponBox[] = [
  { from: [-0.95, -5.8, 10], to: [0.95, -0.6, 19], color: "#8c5a30" },
  { from: [-0.9, -4, 0], to: [0.9, -0.4, 10], color: "#8c5a30" },
  { from: [-1.3, -1.6, -8], to: [1.3, 1.5, 1], color: "#5c6064" },
  // The two hammers.
  { from: [-1.1, 1.5, -0.8], to: [-0.6, 2.5, 0.2], color: STEEL },
  { from: [0.6, 1.5, -0.8], to: [1.1, 2.5, 0.2], color: STEEL },
  { from: [-0.3, -3, -4], to: [0.3, -2.6, 0], color: STEEL },
  ...asPart(WeaponPart.hinged, [
    { from: [-1.3, 0, -35], to: [-0.05, 1.3, -8], color: DARK },
    { from: [0.05, 0, -35], to: [1.3, 1.3, -8], color: DARK },
    { from: [-0.25, 1.1, -35], to: [0.25, 1.6, -8], color: STEEL },
    { from: [-1.2, -1.6, -20], to: [1.2, 0, -8], color: "#8c5a30" },
    ...beadSight(-34.4, -7, 1.5),
  ]),
];
