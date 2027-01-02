import type { ModelBox } from "../solid/box-model.ts";
import { beadSight, ironSights, smallSights } from "./sights.ts";
import { asPart, type WeaponBox, WeaponPart } from "./weapon-part.ts";

/** What no trade is given and anybody may choose. Measured from the grip, in voxels of 2 cm. */

const STEEL = "#33363a";
const DARK = "#22252a";
const BRIGHT_STEEL = "#7d838b";
const HOLES = "#15171a";
const BRASS = "#b08a3c";
const WALNUT = "#74502c";
const BEECH = "#8f5c2e";
const TAN = "#8b7a4e";

/** A pipe, another pipe, and a magazine that sticks out to the left. */
export const STEN_MODEL: readonly WeaponBox[] = [
  { from: [-0.35, -1, 4], to: [0.35, 0, 17], color: STEEL },
  { from: [-0.35, -4.6, 16.4], to: [0.35, 0.4, 17.2], color: STEEL },
  { from: [-0.35, -4.6, 9], to: [0.35, -3.8, 17], color: STEEL },
  { from: [-0.35, -4.2, 0], to: [0.35, -1, 1], color: STEEL },
  { from: [-0.9, -1, -11], to: [0.9, 1, 5], color: DARK },
  { from: [-0.3, -3, -3.4], to: [0.3, -2.6, 0], color: STEEL },
  { from: [0.9, -0.1, -4], to: [1.8, 0.5, -3.2], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [-1.6, -0.9, -12.6], to: [1, 1, -9], color: STEEL },
  { from: [-11.5, -0.6, -12.2], to: [-1.6, 0.6, -9.6], color: BRIGHT_STEEL, part: WeaponPart.magazine },
  // The barrel in its sleeve full of holes.
  { from: [-0.75, -0.7, -20], to: [0.75, 0.8, -12.6], color: STEEL },
  ...[-14.5, -17, -19].map((z): ModelBox => ({ from: [-0.8, -0.2, z], to: [0.8, 0.4, z + 1], color: HOLES })),
  { from: [-0.4, -0.4, -24], to: [0.4, 0.5, -20], color: STEEL },
  ...ironSights(-22, 2.6, 0.5),
];

/** Pressed out of sheet metal by people who used to make headlamps. */
export const GREASE_GUN_MODEL: readonly WeaponBox[] = [
  { from: [-1.3, -1.2, 4], to: [-0.8, -0.7, 17], color: BRIGHT_STEEL },
  { from: [0.8, -1.2, 4], to: [1.3, -0.7, 17], color: BRIGHT_STEEL },
  { from: [-1.3, -4.6, 16.4], to: [1.3, -0.6, 17], color: BRIGHT_STEEL },
  { from: [-0.75, -5, -0.3], to: [0.75, -1, 1.9], color: DARK },
  { from: [-1.4, -1.4, -10], to: [1.4, 1.6, 4], color: STEEL },
  { from: [-1.1, 1.6, -9], to: [1.1, 2, 3], color: DARK },
  // The lid over the opening is all the safety that it has.
  { from: [0.2, 1.7, -6], to: [1.5, 2.2, -1], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [-0.3, -3.2, -3.4], to: [0.3, -2.8, 0], color: STEEL },
  { from: [-0.9, -3, -8.4], to: [0.9, -1, -5], color: STEEL },
  { from: [-0.6, -11, -8], to: [0.6, -1, -5.4], color: BRIGHT_STEEL, part: WeaponPart.magazine },
  { from: [-0.9, -0.8, -12], to: [0.9, 1, -10], color: DARK },
  { from: [-0.5, -0.4, -21], to: [0.5, 0.6, -12], color: STEEL },
  ...ironSights(-20, 2.6, 0.6),
];

/** Short, light and handy: a rifle for whoever had something else to do. */
export const M1_CARBINE_MODEL: readonly WeaponBox[] = [
  { from: [-0.95, -5.4, 11], to: [0.95, -0.6, 19], color: WALNUT },
  { from: [-1, -5.5, 19], to: [1, -0.5, 19.6], color: STEEL },
  { from: [-0.9, -4, 3], to: [0.9, -0.5, 11], color: WALNUT },
  { from: [-0.8, -3.6, 0], to: [0.8, -0.3, 3], color: "#5f4022" },
  // A pouch with two magazines, laced to the stock.
  { from: [-1.7, -4.4, 11.6], to: [-0.95, -1.4, 17], color: TAN },
  { from: [-1.8, -2.2, 11.6], to: [-0.95, -1.2, 14], color: "#6d5f3a" },
  { from: [-1, -1.9, -22], to: [1, 0.3, 0], color: WALNUT },
  { from: [-0.8, 0.3, -22], to: [0.8, 1.2, -9], color: WALNUT },
  { from: [-0.75, 0.3, -9], to: [0.75, 1.7, 3], color: STEEL },
  { from: [0.75, 0.7, -6], to: [1.7, 1.3, -5.2], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [-0.6, -5.6, -7.6], to: [0.6, -1.9, -4.8], color: STEEL, part: WeaponPart.magazine },
  { from: [-0.3, -3.2, -3.6], to: [0.3, -2.8, 0.4], color: STEEL },
  { from: [-1.1, -2, -22.6], to: [1.1, 1.3, -21.6], color: STEEL },
  { from: [-0.4, 0.2, -31], to: [0.4, 1, -22], color: STEEL },
  ...ironSights(-30, 1.8, 1),
];

/** Pressed steel, a long curved magazine, and a new idea. */
export const STG_44_MODEL: readonly WeaponBox[] = [
  { from: [-1, -5.8, 11], to: [1, -0.4, 20], color: BEECH },
  { from: [-1, -3.8, 5], to: [1, -0.2, 11], color: BEECH },
  { from: [-0.8, -5, -0.4], to: [0.8, -1, 2], color: "#5d381c" },
  { from: [-1.2, -1.6, -13], to: [1.2, 1.6, 5], color: STEEL },
  { from: [-1.3, 0, -8], to: [1.3, 0.5, 3], color: DARK },
  { from: [-1.9, 0.6, -6], to: [-1.2, 1.2, -5], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [-0.3, -3.2, -3.8], to: [0.3, -2.8, 0], color: STEEL },
  { from: [-1, -2.6, -11.4], to: [1, -1.4, -7.4], color: DARK },
  // The magazine bends forward in three steps.
  ...asPart(WeaponPart.magazine, [
    { from: [-0.75, -6.4, -11], to: [0.75, -1.6, -7.8], color: STEEL },
    { from: [-0.75, -10, -11.8], to: [0.75, -6.4, -8.6], color: STEEL },
    { from: [-0.75, -13, -13], to: [0.75, -10, -9.8], color: STEEL },
    { from: [-0.8, -13.4, -13.2], to: [0.8, -13, -9.6], color: BRIGHT_STEEL },
  ]),
  // The handguard with its slots, under the tube for the gas.
  { from: [-1.1, -1.5, -23], to: [1.1, 0.7, -13], color: STEEL },
  ...[-15.4, -18.2, -21].map((z): ModelBox => ({ from: [-1.16, -0.7, z], to: [1.16, 0, z + 1.4], color: HOLES })),
  { from: [-0.45, 0.9, -29], to: [0.45, 1.7, -13], color: DARK },
  { from: [-0.45, -0.5, -33], to: [0.45, 0.4, -23], color: STEEL },
  { from: [-0.7, -0.7, -34.4], to: [0.7, 0.6, -33], color: DARK },
  ...ironSights(-30, -8, 1.2),
];

/** Made for people who jump out of aircraft and would like to keep a machine gun. */
export const FG_42_MODEL: readonly WeaponBox[] = [
  { from: [-0.9, -3.4, 7], to: [0.9, 1.4, 17], color: BEECH },
  { from: [-1, -3.8, 17], to: [1, 1.6, 18], color: DARK },
  { from: [-0.75, -5.6, 0.6], to: [0.75, -3, 3.2], color: BEECH },
  { from: [-0.75, -3, -0.4], to: [0.75, -1, 2], color: BEECH },
  { from: [-1, -1.4, -12], to: [1, 1.6, 7], color: STEEL },
  { from: [1, 0.3, -6], to: [1.9, 0.9, -5], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [-0.3, -3, -3.8], to: [0.3, -2.6, 0], color: STEEL },
  { from: [-8.6, -0.7, -8.6], to: [-1, 0.7, -5.6], color: DARK, part: WeaponPart.magazine },
  { from: [-1.1, -1.4, -21], to: [1.1, 0.6, -12], color: BEECH },
  ...[-14, -16, -18, -20].map((z): ModelBox => ({ from: [-1.16, -1, z], to: [1.16, 0.2, z + 0.7], color: "#5d381c" })),
  { from: [-0.5, 0.2, -35], to: [0.5, 1.1, -12], color: STEEL },
  { from: [-0.4, -0.9, -29], to: [0.4, -0.1, -21], color: DARK },
  // The bipod lies along the barrel, and the muzzle has rings.
  { from: [-1.3, -1, -33], to: [-0.8, -0.4, -20], color: STEEL },
  { from: [0.8, -1, -33], to: [1.3, -0.4, -20], color: STEEL },
  ...[-36.4, -38, -39.6].map((z): ModelBox => ({ from: [-0.8, -0.1, z], to: [0.8, 1.4, z + 1], color: DARK })),
  { from: [-0.5, 0.2, -40], to: [0.5, 1.1, -35], color: STEEL },
  ...ironSights(-33, 1, 1.1),
];

/** Its magazine stands on top, so the sights look past it on the left; ours are raised over the receiver. */
export const BREN_MODEL: readonly WeaponBox[] = [
  { from: [-1.1, -5.6, 11], to: [1.1, 0.2, 21], color: WALNUT },
  { from: [-1, -3.4, 5], to: [1, 0, 11], color: WALNUT },
  { from: [-0.8, -5, -0.3], to: [0.8, -1.2, 2.2], color: WALNUT },
  { from: [-1.2, -2, -15], to: [1.2, 1.4, 6], color: STEEL },
  { from: [1.2, -0.7, -5], to: [2.3, 0, -4], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [-0.3, -3.4, -3.8], to: [0.3, -3, 0.2], color: STEEL },
  // Off to the left, so that whoever aims can see.
  ...asPart(WeaponPart.magazine, [
    { from: [-2.9, 1, -11.6], to: [-1.5, 6, -8], color: DARK },
    { from: [-2.9, 6, -12.4], to: [-1.5, 10, -8.8], color: DARK },
    { from: [-2.9, 10, -13.6], to: [-1.5, 13, -10], color: DARK },
  ]),
  { from: [-3.1, 0.2, -12.4], to: [-1.1, 1.5, -7.4], color: STEEL },
  { from: [-0.75, -0.6, -40], to: [0.75, 0.9, -15], color: STEEL },
  { from: [-0.5, 0.9, -24], to: [0.5, 2.2, -17], color: WALNUT },
  { from: [-0.5, -1.8, -33], to: [0.5, -0.9, -15], color: DARK },
  { from: [-1.1, -0.9, -45], to: [1.1, 1.2, -42], color: STEEL },
  { from: [-0.9, -0.7, -42], to: [0.9, 1, -40], color: BRIGHT_STEEL },
  { from: [-2.2, -7, -33], to: [-1.6, -1.4, -32], color: STEEL },
  { from: [1.6, -7, -33], to: [2.2, -1.4, -32], color: STEEL },
  { from: [-2.2, -1.9, -33.2], to: [2.2, -1, -31.8], color: STEEL },
  ...ironSights(-39, -6, 1.2),
];

/** Somebody has taken it off its tripod and wound a strap around it. */
export const BROWNING_MODEL: readonly WeaponBox[] = [
  { from: [-0.9, -4.6, -0.2], to: [0.9, -1.4, 2.2], color: WALNUT },
  { from: [-0.5, -2, 5], to: [0.5, -0.8, 15], color: STEEL },
  { from: [-1, -4.6, 14.4], to: [1, 0.6, 15.8], color: WALNUT },
  // A receiver like a shoe box, with a lid.
  { from: [-1.6, -2.2, -15], to: [1.6, 1.3, 5], color: STEEL },
  { from: [-1.66, -1.2, -12], to: [1.66, 0.2, 2], color: DARK },
  { from: [-1.7, 1.3, -14], to: [1.7, 1.9, -1], color: DARK, part: WeaponPart.hinged },
  { from: [1.6, -0.6, -5], to: [3, 0.1, -4], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [-0.3, -3.4, -3.8], to: [0.3, -3, 0], color: STEEL },
  // The box with the belt, painted once and never again.
  ...asPart(WeaponPart.magazine, [
    { from: [-6.4, -7.4, -13.4], to: [-1.8, 0, -5.6], color: "#4e5a34" },
    { from: [-6.5, -1.2, -13.5], to: [-1.7, -0.6, -5.5], color: "#3a4427" },
    { from: [-4.4, 0, -11], to: [-1.5, 1.3, -8.4], color: BRASS },
    { from: [-6.45, -5, -11], to: [-6.35, -2.6, -8], color: "#d7cfa8" },
  ]),
  { from: [-1.3, -1.2, -38], to: [1.3, 1.4, -15], color: STEEL },
  ...[-18, -21.4, -24.8, -28.2, -31.6, -35].flatMap((z): ModelBox[] => [
    { from: [-1.36, -0.5, z - 0.7], to: [1.36, 0.6, z + 0.7], color: HOLES },
    { from: [-0.5, 1.36, z - 0.7], to: [0.5, 1.46, z + 0.7], color: HOLES },
  ]),
  { from: [-0.6, -0.5, -42], to: [0.6, 0.7, -38], color: DARK },
  // The strap that it is carried by.
  { from: [-1.6, -2.6, -30], to: [1.6, -1.2, -28.6], color: TAN },
  { from: [-1.6, -3.2, -26], to: [1.6, -1.2, -24], color: TAN },
  ...ironSights(-36.6, 1.6, 1.4),
];

/** A humpback of polished steel, and shells for five ducks. */
export const AUTO_5_MODEL: readonly WeaponBox[] = [
  { from: [-0.95, -5.8, 11], to: [0.95, -0.4, 20], color: "#80502a" },
  { from: [-1, -5.9, 20], to: [1, -0.3, 20.8], color: DARK },
  { from: [-0.9, -4, 3], to: [0.9, -0.2, 11], color: "#80502a" },
  { from: [-1.1, -1.8, -11], to: [1.1, 1.5, 2], color: STEEL },
  { from: [-1.05, 1.5, -9], to: [1.05, 2, 1], color: STEEL },
  { from: [-0.9, 0, 2], to: [0.9, 1.7, 3.4], color: STEEL },
  { from: [1.1, 0.2, -6], to: [2, 0.8, -5], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [1.08, -0.4, -9], to: [1.16, 0.9, -3], color: BRASS },
  { from: [-0.3, -3.2, -4], to: [0.3, -2.8, 0], color: BRASS },
  { from: [-1.2, -2, -26], to: [1.2, 0.2, -11], color: "#80502a" },
  ...[-14, -16.5, -19, -21.5, -24].map(
    (z): ModelBox => ({ from: [-1.26, -1.6, z], to: [1.26, -0.4, z + 1.2], color: "#5f3a1c" }),
  ),
  { from: [-0.65, 0.3, -38], to: [0.65, 1.6, -11], color: STEEL },
  { from: [-0.5, -1.4, -28], to: [0.5, -0.3, -26], color: STEEL },
  ...beadSight(-37.4, -9, 1.6),
];

/** Somebody had a fine shotgun, and a saw. */
export const SAWN_OFF_MODEL: readonly WeaponBox[] = [
  { from: [-0.85, -5.4, 2.6], to: [0.85, -2, 5.6], color: "#8c5a30" },
  { from: [-0.9, -4, 0], to: [0.9, -0.4, 3.4], color: "#8c5a30" },
  { from: [-0.95, -5.8, 4.4], to: [0.95, -4.6, 6], color: TAN },
  { from: [-1.4, -1.6, -8], to: [1.4, 1.5, 1], color: "#8d8f8c" },
  { from: [-1.44, -1, -6.4], to: [1.44, 0.6, -2], color: "#a4a69f" },
  { from: [-1.1, 1.5, -0.8], to: [-0.6, 2.6, 0.2], color: STEEL },
  { from: [0.6, 1.5, -0.8], to: [1.1, 2.6, 0.2], color: STEEL },
  { from: [-0.3, -3, -4], to: [0.3, -2.6, 0], color: STEEL },
  ...asPart(WeaponPart.hinged, [
    { from: [-1.45, -0.2, -21], to: [-0.05, 1.4, -8], color: DARK },
    { from: [0.05, -0.2, -21], to: [1.45, 1.4, -8], color: DARK },
    // The cut is still bright.
    { from: [-1.46, -0.21, -21.3], to: [-0.05, 1.41, -21], color: BRIGHT_STEEL },
    { from: [0.05, -0.21, -21.3], to: [1.46, 1.41, -21], color: BRIGHT_STEEL },
    { from: [-1.1, 0.2, -21.4], to: [-0.4, 1, -21.2], color: HOLES },
    { from: [0.4, 0.2, -21.4], to: [1.1, 1, -21.2], color: HOLES },
    { from: [-1.3, -1.8, -17], to: [1.3, -0.1, -8], color: "#8c5a30" },
    ...beadSight(-20.6, -7, 1.4),
  ]),
];

/** Six rounds as thick as a thumb. */
export const WEBLEY_MODEL: readonly WeaponBox[] = [
  { from: [-0.7, -4.6, 0.8], to: [0.7, -1.4, 3], color: "#2b2320" },
  { from: [-0.7, -1.6, -0.2], to: [0.7, 1, 2.2], color: "#2b2320" },
  { from: [-0.4, -5.2, 1.4], to: [0.4, -4.6, 2.6], color: BRIGHT_STEEL },
  { from: [-0.6, 0.4, -5.4], to: [0.6, 2.9, 2], color: STEEL },
  { from: [-0.3, 2.2, 1.6], to: [0.3, 3.4, 2.8], color: DARK },
  { from: [-1.3, 0.2, -4.6], to: [1.3, 2.4, -0.8], color: BRIGHT_STEEL, part: WeaponPart.magazine },
  { from: [-1.35, 0.9, -4.4], to: [1.35, 1.7, -1], color: STEEL, part: WeaponPart.magazine },
  { from: [-0.5, 1.2, -12], to: [0.5, 2.5, -5.4], color: STEEL },
  { from: [-0.3, 2.5, -11.6], to: [0.3, 2.9, -5.4], color: DARK },
  { from: [-0.3, -1.2, -3.2], to: [0.3, -0.8, -0.2], color: STEEL },
  { from: [-0.3, -1.2, -3.4], to: [0.3, 0.6, -3], color: STEEL },
  { from: [-0.9, 2.2, -0.8], to: [-0.5, 3, 0.6], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  ...smallSights(-11.4, 1, 2.9),
];

/** A broom handle with twenty rounds before the trigger. */
export const MAUSER_C96_MODEL: readonly WeaponBox[] = [
  { from: [-0.6, -4.8, 0.8], to: [0.6, -1.2, 2.4], color: "#6e4424" },
  { from: [-0.7, -5.2, 0.6], to: [0.7, -4.4, 2.8], color: "#6e4424" },
  ...[-4, -3.2, -2.4].map((y): ModelBox => ({ from: [-0.64, y, 0.76], to: [0.64, y + 0.3, 2.44], color: "#4d2e18" })),
  { from: [-0.6, -1.2, -6], to: [0.6, 1.4, 2.4], color: STEEL },
  { from: [-0.5, 1.4, -5], to: [0.5, 2.8, 3], color: DARK, part: WeaponPart.bolt },
  { from: [-0.9, 2, 2], to: [0.9, 2.6, 3], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [-0.3, 1.6, 3], to: [0.3, 3, 3.8], color: STEEL },
  { from: [-0.6, -5.4, -6], to: [0.6, -1, -3.2], color: STEEL, part: WeaponPart.magazine },
  { from: [-0.64, -5.8, -6.1], to: [0.64, -5.4, -3.1], color: BRIGHT_STEEL, part: WeaponPart.magazine },
  { from: [-0.3, -2.2, -2.8], to: [0.3, -1.8, -0.2], color: STEEL },
  { from: [-0.35, 1.2, -13], to: [0.35, 2.1, -5], color: STEEL },
  ...smallSights(-12.6, -0.6, 2.2),
];

/** A flare pistol that has been told to do more. */
export const GRENADE_PISTOL_MODEL: readonly WeaponBox[] = [
  { from: [-0.7, -4.6, 0.4], to: [0.7, -0.8, 2.6], color: "#2b2320" },
  { from: [-0.8, -0.8, -3], to: [0.8, 1.6, 2.4], color: STEEL },
  { from: [-0.3, 1.4, 1.6], to: [0.3, 2.8, 2.6], color: DARK, part: WeaponPart.bolt },
  { from: [-0.3, -2.2, -2.8], to: [0.3, -1.8, 0], color: STEEL },
  // A thin stock against the kick of it.
  { from: [-0.3, -1.6, 2.4], to: [0.3, -1, 13], color: BRIGHT_STEEL },
  { from: [-0.9, -4, 12.6], to: [0.9, 0.6, 13.4], color: DARK },
  { from: [-1, -0.4, -11], to: [1, 1.7, -3], color: STEEL },
  { from: [-1.15, -0.6, -11.6], to: [1.15, 1.9, -10.6], color: DARK },
  ...asPart(WeaponPart.magazine, [
    { from: [-1.5, -1, -16], to: [1.5, 2.2, -11.8], color: "#5c6048" },
    { from: [-1.1, -0.6, -18], to: [1.1, 1.8, -16], color: "#5c6048" },
    { from: [-1.6, 0.2, -14.4], to: [1.6, 1, -13.4], color: "#c9b83f" },
    { from: [-0.5, 0, -18.6], to: [0.5, 1.2, -18], color: BRIGHT_STEEL },
  ]),
  ...smallSights(-10.8, 1, 1.9),
];

/** One tube, one bulb, one try. */
export const PANZERFAUST_MODEL: readonly WeaponBox[] = [
  { from: [-1.3, 1.6, -18], to: [1.3, 4.2, 26], color: TAN },
  { from: [-1.5, 1.4, 25], to: [1.5, 4.4, 27], color: "#6d5f3a" },
  { from: [-0.7, -3.4, -1], to: [0.7, 1.6, 1], color: "#5d4527" },
  { from: [-0.6, 4.2, -9], to: [0.6, 4.8, -1], color: STEEL },
  { from: [-5.2, 4.4, -10], to: [-1.2, 4.8, -9], color: STEEL },
  { from: [-5.2, 4.6, -10], to: [-4.8, 6, -9.6], color: STEEL },
  // The red words about the flame behind it. Nobody has read them twice.
  { from: [-1.36, 2.2, 12], to: [1.36, 3.4, 22], color: "#9c3227" },
  ...asPart(WeaponPart.magazine, [
    { from: [-1.6, 1.2, -21], to: [1.6, 4.6, -18], color: TAN },
    { from: [-2.6, 0.2, -24], to: [2.6, 5.6, -21], color: TAN },
    { from: [-3.4, -0.6, -30], to: [3.4, 6.4, -24], color: TAN },
    { from: [-2.4, 0.4, -33], to: [2.4, 5.4, -30], color: "#7a6b44" },
    { from: [-1.1, 1.8, -35], to: [1.1, 4, -33], color: "#6d5f3a" },
  ]),
];

const HAFT = "#8a6238";
const EDGE = "#b4bbbe";
const RUST = "#7c4a2c";

/** What hangs in every barn. Held with the point up. */
export const AXE_MODEL: readonly WeaponBox[] = [
  { from: [-0.6, -6, -0.8], to: [0.6, 21, 0.8], color: HAFT },
  { from: [-0.7, -7, -1.2], to: [0.7, -5.6, 1.2], color: HAFT },
  { from: [-0.9, 18, -1.6], to: [0.9, 23, 1.8], color: STEEL },
  { from: [-0.7, 17.4, -5], to: [0.7, 23, -1.6], color: STEEL },
  { from: [-0.5, 16.2, -7.4], to: [0.5, 24, -5], color: "#5a6064" },
  { from: [-0.25, 15.6, -8.4], to: [0.25, 24.6, -7.4], color: EDGE },
  { from: [-0.75, 18.6, -4.6], to: [0.75, 20, -3], color: "#9c3227" },
  { from: [-0.62, 1, -0.86], to: [0.62, 4, 0.86], color: TAN },
];

/** A cavalry sabre, somebody's grandfather's. */
export const SABRE_MODEL: readonly WeaponBox[] = [
  { from: [-0.55, -3.6, -0.8], to: [0.55, 2, 0.8], color: "#22201e" },
  { from: [-0.7, -4.6, -1], to: [0.7, -3.4, 1.2], color: BRASS },
  // The guard that goes around the fist.
  { from: [-0.9, 1.8, -3.4], to: [0.9, 2.6, 1.8], color: BRASS },
  { from: [-0.5, -3.8, -3.4], to: [0.5, 2.2, -2.8], color: BRASS },
  { from: [-0.5, -4.2, -3.2], to: [0.5, -3.6, -0.6], color: BRASS },
  { from: [-0.22, 2.6, -1], to: [0.22, 12, 0.7], color: EDGE },
  { from: [-0.22, 12, -0.7], to: [0.22, 21, 1], color: EDGE },
  { from: [-0.22, 21, -0.2], to: [0.22, 27, 1.4], color: EDGE },
  { from: [-0.2, 27, 0.5], to: [0.2, 30, 1.9], color: EDGE },
  { from: [-0.26, 3.4, 0], to: [0.26, 20, 0.35], color: "#8a9196" },
];

/** For fence posts. */
export const SLEDGEHAMMER_MODEL: readonly WeaponBox[] = [
  { from: [-0.7, -7, -0.9], to: [0.7, 21, 0.9], color: HAFT },
  { from: [-0.8, -1, -1], to: [0.8, 5, 1], color: "#2e2a24" },
  { from: [-2.2, 19.4, -5.4], to: [2.2, 24.4, 5.4], color: STEEL },
  { from: [-2.5, 19, -6.4], to: [2.5, 24.8, -4.6], color: "#4d5358" },
  { from: [-2.5, 19, 4.6], to: [2.5, 24.8, 6.4], color: "#4d5358" },
  { from: [-2.2, 19.5, -6.6], to: [2.2, 24.3, -6.3], color: EDGE },
  { from: [-2.26, 20.4, -1.4], to: [2.26, 23.6, 1.4], color: RUST },
];

/** Pipes around a tank, and a small flame that never goes out. */
export const FLAMETHROWER_MODEL: readonly WeaponBox[] = [
  { from: [-0.8, -5, -0.4], to: [0.8, -1, 1.9], color: "#573d24" },
  { from: [-0.3, -3.2, -3.6], to: [0.3, -2.8, -0.2], color: "#33363a" },
  { from: [-0.9, -3.8, 5], to: [0.9, -0.4, 14], color: "#7b5a36" },
  { from: [-1, -5, 14], to: [1, -0.2, 16], color: "#7b5a36" },
  { from: [-1.2, -1.4, -10], to: [1.2, 1.4, 5], color: "#33363a" },
  { from: [-0.6, 1.4, -8], to: [0.6, 2, 3], color: "#a8673c" },
  { from: [1.2, -0.4, -7], to: [2, 0.4, 2], color: "#a8673c" },
  ...asPart(WeaponPart.magazine, [
    { from: [-1.8, -8, -12], to: [1.8, -1.6, -5.4], color: "#9c3227" },
    { from: [-1.4, -8.8, -11.4], to: [1.4, -8, -6], color: "#6d221a" },
    { from: [-1.86, -4.6, -12.1], to: [1.86, -3.6, -5.3], color: "#c9b83f" },
    { from: [-0.5, -1.8, -9.4], to: [0.5, -1.2, -8], color: "#b08a3c" },
  ]),
  { from: [1.4, 0.8, -4], to: [2.6, 2, -2.8], color: "#9c3227", part: WeaponPart.bolt },
  { from: [-0.8, -0.7, -34], to: [0.8, 0.9, -10], color: "#33363a" },
  ...[-14, -18, -22, -26].map((z): ModelBox => ({ from: [-1.1, -1, z], to: [1.1, 1.2, z + 1.2], color: "#22252a" })),
  { from: [-0.35, -1.7, -33], to: [0.35, -1.1, -10], color: "#a8673c" },
  { from: [-1.5, -1.4, -37], to: [1.5, 1.6, -34], color: "#22252a" },
  { from: [-1, -0.9, -38], to: [1, 1.1, -37], color: "#14150f" },
  { from: [-0.4, -2.3, -37.6], to: [0.4, -1.4, -36], color: "#ff9a3a" },
  ...beadSight(-33, -8, 1.6),
];
