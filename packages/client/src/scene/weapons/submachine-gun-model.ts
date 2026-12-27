import type { ModelBox } from "../solid/box-model.ts";
import { ironSights } from "./sights.ts";
import { asPart, type WeaponBox, WeaponPart } from "./weapon-part.ts";

const WOOD = "#7a4a28";
const STEEL = "#2f3236";
const BRIGHT_STEEL = "#6b7078";

/** Short, with its magazine in front of the trigger. Measured from its grip, in voxels of 2 cm. */
export const THOMPSON_MODEL: readonly WeaponBox[] = [
  // Stock and grip.
  { from: [-0.9, -5.4, 9], to: [0.9, -0.6, 16], color: WOOD },
  { from: [-0.9, -3.4, 3], to: [0.9, -0.4, 9], color: WOOD },
  { from: [-0.8, -4.4, -0.6], to: [0.8, -0.8, 1.6], color: WOOD },
  // Receiver, with the bolt on its side.
  { from: [-1, -1, -13], to: [1, 1.9, 3], color: STEEL },
  { from: [1, 0.7, -8], to: [1.7, 1.3, -7], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [-0.3, -2.4, -4], to: [0.3, -2, -0.6], color: STEEL },
  // The magazine.
  { from: [-0.6, -9.5, -8.6], to: [0.6, -1, -5.2], color: BRIGHT_STEEL, part: WeaponPart.magazine },
  // Forestock and barrel with its cooling rings.
  { from: [-1, -1.6, -20], to: [1, -0.1, -13], color: WOOD },
  { from: [-0.6, 0, -25], to: [0.6, 1.2, -13], color: STEEL },
  ...[-14.5, -16.5, -18.5, -20.5].map(
    (z): ModelBox => ({ from: [-0.9, -0.1, z], to: [0.9, 1.5, z + 1], color: STEEL }),
  ),
  { from: [-0.9, -0.2, -27], to: [0.9, 1.4, -25], color: STEEL },
  ...ironSights(-26.4, 1.2, 1.4),
];

const BLACK = "#202327";
const BAKELITE = "#3c2b22";

/** All steel, with its stock folded out and a long straight magazine. */
export const MP40_MODEL: readonly WeaponBox[] = [
  // The grip, and the thin stock with its shoulder plate.
  { from: [-0.8, -5, -0.4], to: [0.8, -0.8, 1.8], color: BAKELITE },
  { from: [-0.7, -1.4, 3], to: [-0.2, -0.7, 17], color: STEEL },
  { from: [0.2, -1.4, 3], to: [0.7, -0.7, 17], color: STEEL },
  { from: [-0.9, -4.6, 16.4], to: [0.9, -0.4, 17.2], color: STEEL },
  // The tube of the receiver and the bakelite under it.
  { from: [-1, -0.6, -11], to: [1, 1.6, 3.4], color: BLACK },
  { from: [-1, -1.9, -12], to: [1, -0.6, -0.4], color: BAKELITE },
  { from: [1, 0.5, -5.4], to: [1.7, 1.1, -4.6], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [-0.3, -3.2, -3.6], to: [0.3, -2.8, -0.2], color: STEEL },
  // The magazine, whose holder is gripped by the left hand.
  { from: [-1, -3.4, -13.4], to: [1, 0.8, -9.8], color: STEEL },
  { from: [-0.6, -13, -12.8], to: [0.6, -3.4, -10.4], color: BLACK, part: WeaponPart.magazine },
  // The bare barrel with the rest below it.
  { from: [-0.5, -0.1, -25], to: [0.5, 0.9, -11], color: STEEL },
  { from: [-0.3, -1, -23.6], to: [0.3, -0.1, -15], color: BAKELITE },
  { from: [-0.8, -0.3, -26], to: [0.8, 1.2, -23.6], color: BLACK },
  ...ironSights(-24.6, -7, 1),
];

const BIRCH = "#9a6a38";

/** A full wooden stock, a drum, and a jacket whose slanted front keeps the muzzle down. */
export const PPSH_MODEL: readonly WeaponBox[] = [
  { from: [-0.95, -5.8, 9], to: [0.95, -0.6, 17], color: BIRCH },
  { from: [-0.9, -4, 2], to: [0.9, -0.4, 9], color: BIRCH },
  { from: [-1, -2, -8], to: [1, -0.2, 2], color: BIRCH },
  // The receiver and its bolt.
  { from: [-1, -0.2, -11], to: [1, 1.7, 3.4], color: STEEL },
  { from: [1, 0.4, -4.6], to: [1.8, 1, -3.8], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [-0.3, -3.4, -3.4], to: [0.3, -3, 0.4], color: STEEL },
  // A drum, as round as boxes can be.
  ...asPart(WeaponPart.magazine, [
    { from: [-1.5, -8.6, -12.6], to: [1.5, -1, -8.2], color: BLACK },
    { from: [-1.5, -7.2, -14.4], to: [1.5, -2.2, -6.4], color: BLACK },
    { from: [-1.6, -5.8, -11.4], to: [1.6, -3.8, -9.4], color: BRIGHT_STEEL },
  ]),
  // The jacket and its holes.
  { from: [-0.9, -0.5, -27], to: [0.9, 1.7, -11], color: STEEL },
  { from: [-0.9, 0.5, -28.4], to: [0.9, 1.7, -27], color: STEEL },
  ...[-14, -17, -20, -23].map((z): ModelBox => ({ from: [-0.96, 0.2, z - 1], to: [0.96, 1, z + 1], color: "#15171a" })),
  ...ironSights(-26.6, -8, 1.4),
];
