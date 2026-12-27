import type { ModelBox } from "../solid/box-model.ts";
import { ironSights } from "./sights.ts";
import { asPart, type WeaponBox, WeaponPart } from "./weapon-part.ts";

const WOOD = "#5e3b20";
const STEEL = "#2c2f32";
const BRIGHT_STEEL = "#5d6268";

/** Long and heavy, with a folded bipod. Measured from its grip, in voxels of 2 cm. */
export const BAR_MODEL: readonly WeaponBox[] = [
  // Stock and grip.
  { from: [-1.1, -6, 11], to: [1.1, -0.4, 21], color: WOOD },
  { from: [-1, -4, 4], to: [1, -0.4, 11], color: WOOD },
  { from: [-0.8, -5, -0.4], to: [0.8, -1, 2.2], color: WOOD },
  // A deep receiver over the magazine.
  { from: [-1.3, -2.4, -15], to: [1.3, 1.8, 4], color: STEEL },
  { from: [-1.8, 0.2, -11], to: [-1.3, 0.9, -9.6], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [-0.8, -8.4, -12], to: [0.8, -2.4, -7], color: BRIGHT_STEEL, part: WeaponPart.magazine },
  // Forestock, gas tube and barrel.
  { from: [-1.5, -2.2, -27], to: [1.5, 0.9, -15], color: WOOD },
  { from: [-0.5, -1.5, -38], to: [0.5, -0.6, -27], color: STEEL },
  { from: [-0.6, 0, -44], to: [0.6, 1.2, -27], color: STEEL },
  { from: [-0.9, -0.2, -47], to: [0.9, 1.4, -44], color: BRIGHT_STEEL },
  // The bipod, folded back along the barrel.
  { from: [-1.7, -1.3, -43], to: [-1.1, -0.7, -28], color: STEEL },
  { from: [1.1, -1.3, -43], to: [1.7, -0.7, -28], color: STEEL },
  { from: [-1.7, -1.4, -43.6], to: [1.7, 0, -42.6], color: STEEL },
  ...ironSights(-42, 1.6, 1.2),
];

const GREY = "#3a3d40";
const HOLES = "#15171a";

/** Its barrel lies in a jacket full of holes. The belt runs out of a drum on the left. */
export const MG42_MODEL: readonly WeaponBox[] = [
  // The stock, flared at the shoulder, and the grip.
  { from: [-1, -3.4, 9], to: [1, 0.6, 17], color: "#4a3322" },
  { from: [-1.2, -5, 17], to: [1.2, 1.2, 22], color: "#4a3322" },
  { from: [-0.8, -5.2, -0.4], to: [0.8, -1.2, 2], color: "#2a211b" },
  // The square receiver, its cover, and the bolt on the right.
  { from: [-1.4, -1.6, -16], to: [1.4, 1.5, 9], color: GREY },
  { from: [-1.5, 1.5, -13], to: [1.5, 2.1, 0], color: STEEL, part: WeaponPart.hinged },
  { from: [1.4, 0, -7], to: [2.6, 0.7, -6], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  // The drum, and the first rounds of the belt.
  { from: [-5.6, -4, -12], to: [-1.4, 0.4, -7.4], color: GREY, part: WeaponPart.magazine },
  { from: [-5.8, -2.6, -11], to: [-5.6, -1, -8.4], color: BRIGHT_STEEL, part: WeaponPart.magazine },
  { from: [-2.4, 0.4, -11], to: [-1.4, 1.6, -8.4], color: "#b08a3c", part: WeaponPart.magazine },
  // The jacket, with holes along both sides, and the muzzle.
  { from: [-1.2, -1.1, -40], to: [1.2, 1.4, -16], color: GREY },
  ...[-19, -23, -27, -31, -35, -39].flatMap((z): ModelBox[] => [
    { from: [-1.26, -0.4, z], to: [-1.18, 0.7, z + 2], color: HOLES },
    { from: [1.18, -0.4, z], to: [1.26, 0.7, z + 2], color: HOLES },
    { from: [-0.6, 1.38, z], to: [0.6, 1.46, z + 2], color: HOLES },
  ]),
  { from: [-0.6, -0.4, -43], to: [0.6, 0.8, -40], color: STEEL },
  { from: [-1, -0.8, -46], to: [1, 1.2, -43], color: STEEL },
  // The bipod stands out below.
  { from: [-2.2, -7, -38.6], to: [-1.6, -1, -37.6], color: STEEL },
  { from: [1.6, -7, -38.6], to: [2.2, -1, -37.6], color: STEEL },
  { from: [-2.2, -1.6, -38.8], to: [2.2, -0.8, -37.4], color: STEEL },
  ...ironSights(-38, -14, 1.4),
];

const PAN = "#26292c";

/** Its rounds lie in a flat pan on top, which turns as it fires. */
export const DP_27_MODEL: readonly WeaponBox[] = [
  { from: [-1.1, -6, 11], to: [1.1, -0.4, 21], color: "#8f5c2e" },
  { from: [-1, -4.2, 3], to: [1, -0.6, 11], color: "#8f5c2e" },
  { from: [-0.8, -4.8, -0.2], to: [0.8, -1, 2.4], color: "#8f5c2e" },
  { from: [-1.2, -1.8, -15], to: [1.2, 1.3, 5], color: STEEL },
  { from: [1.2, -0.6, -6], to: [2.2, 0.1, -5], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  // The pan, as round as boxes can be, with its ribs.
  ...asPart(WeaponPart.magazine, [
    { from: [-2.6, 0.7, -12.6], to: [2.6, 1.8, -1.4], color: PAN },
    { from: [-5.6, 0.7, -9.6], to: [5.6, 1.8, -4.4], color: PAN },
    { from: [-4.4, 0.7, -11.4], to: [4.4, 1.8, -2.6], color: PAN },
    { from: [-4, 1.8, -7.3], to: [4, 1.95, -6.7], color: BRIGHT_STEEL },
    { from: [-0.3, 1.8, -11], to: [0.3, 1.95, -3], color: BRIGHT_STEEL },
  ]),
  // The jacket with its long slots, the barrel, and the funnel at its end.
  { from: [-1, -1.2, -34], to: [1, 1.2, -15], color: STEEL },
  ...[-19, -24, -29].map((z): ModelBox => ({ from: [-1.06, -0.4, z - 1.6], to: [1.06, 0.4, z + 1.6], color: HOLES })),
  { from: [-0.5, -0.4, -43], to: [0.5, 0.7, -34], color: STEEL },
  { from: [-1, -0.9, -47], to: [1, 1.2, -43], color: BRIGHT_STEEL },
  { from: [-2.4, -7, -33], to: [-1.8, -1, -32], color: STEEL },
  { from: [1.8, -7, -33], to: [2.4, -1, -32], color: STEEL },
  { from: [-2.4, -1.8, -33.2], to: [2.4, -1, -31.8], color: STEEL },
  ...ironSights(-33.4, 2.4, 1.1),
];
