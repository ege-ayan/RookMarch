import type { ModelBox } from "../solid/box-model.ts";
import { ironSights, smallSights } from "./sights.ts";
import { asPart, type WeaponBox, WeaponPart } from "./weapon-part.ts";

/** Less common guns that every country had in its stores as well. Measured from the grip, in voxels of 2 cm. */

const STEEL = "#33363a";
const DARK = "#22252a";
const BRIGHT_STEEL = "#7d838b";
const HOLES = "#15171a";
const BRASS = "#b08a3c";
const WALNUT = "#6e4727";
const BIRCH = "#9a6a38";
const PLAIN_PINE = "#a88350";
const JUNGLE = "#5f6b3a";
const EARTH = "#8a7747";
const BLACK_GRIP = "#2b2320";

/** Painted for the jungle, with its magazine on top. Ours leans to the left, so that whoever aims can see. */
export const OWEN_MODEL: readonly WeaponBox[] = [
  { from: [-0.5, -1.4, 4], to: [0.5, -0.6, 16], color: STEEL },
  { from: [-0.5, -4.8, 8], to: [0.5, -4, 16], color: STEEL },
  { from: [-0.8, -5.2, 15.6], to: [0.8, -0.2, 16.8], color: WALNUT },
  { from: [-0.8, -4.8, -0.2], to: [0.8, -0.9, 1.9], color: WALNUT },
  { from: [-1, -1, -11], to: [1, 1.5, 5], color: JUNGLE },
  { from: [-1.04, -0.2, -9], to: [1.04, 0.5, -6], color: EARTH },
  { from: [-1.04, 0.5, -2], to: [1.04, 1.2, 2], color: EARTH },
  { from: [1, 0.1, -4.4], to: [1.8, 0.7, -3.6], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [-0.3, -3.4, -4], to: [0.3, -3, 0], color: STEEL },
  // The second grip.
  { from: [-0.75, -5, -11.4], to: [0.75, -0.9, -9.4], color: WALNUT },
  { from: [-2.6, 0.4, -8.6], to: [-0.9, 2, -5.4], color: STEEL },
  ...asPart(WeaponPart.magazine, [
    { from: [-2.5, 1.6, -8.2], to: [-1.3, 12, -5.8], color: DARK },
    { from: [-2.55, 12, -8.3], to: [-1.25, 12.6, -5.7], color: BRIGHT_STEEL },
  ]),
  { from: [-0.45, -0.3, -23], to: [0.45, 0.6, -11], color: STEEL },
  ...[-13, -15, -17].map((z): ModelBox => ({ from: [-0.75, -0.6, z], to: [0.75, 0.9, z + 0.9], color: STEEL })),
  { from: [-0.7, -0.5, -25], to: [0.7, 0.8, -23], color: DARK },
  ...ironSights(-22, 2, 0.6),
];

/** A drainpipe with a spring in it, and a trough in front for the bomb. */
export const PIAT_MODEL: readonly WeaponBox[] = [
  { from: [-1.9, 1.2, -14], to: [1.9, 5, 22], color: JUNGLE },
  { from: [-2.4, -1.4, 21], to: [2.4, 6, 24], color: "#7b6d49" },
  { from: [-2.2, 0.9, -15], to: [2.2, 5.3, -13], color: DARK },
  // The trough is open on top, and the bomb lies in it.
  { from: [-2.6, 0.6, -29], to: [2.6, 1.6, -15], color: "#4a5530" },
  { from: [-2.8, 1, -29], to: [-2, 4, -15], color: "#4a5530" },
  { from: [2, 1, -29], to: [2.8, 4, -15], color: "#4a5530" },
  ...asPart(WeaponPart.magazine, [
    { from: [-1.5, 1.7, -24], to: [1.5, 4.7, -16.4], color: "#59603d" },
    { from: [-1.1, 2.1, -27], to: [1.1, 4.3, -24], color: "#59603d" },
    { from: [-0.6, 2.6, -29], to: [0.6, 3.8, -27], color: BRASS },
    { from: [-1.55, 2.8, -20], to: [1.55, 3.6, -19], color: "#a13a2a" },
  ]),
  { from: [-0.7, -4, -1.2], to: [0.7, 1.4, 1.2], color: STEEL },
  { from: [-0.3, -4.4, -4.4], to: [0.3, -3.8, 1], color: STEEL },
  { from: [-0.3, -4.4, -4.4], to: [0.3, 1.2, -3.8], color: STEEL },
  { from: [-0.8, -5.6, 10], to: [0.8, 1.2, 13], color: "#7b6d49" },
  { from: [-0.35, -5, -12], to: [0.35, 1.2, -11.2], color: STEEL },
  { from: [-5, 4.4, -13], to: [-1.8, 4.8, -12], color: STEEL },
  { from: [-5.2, 4.6, -13], to: [-4.8, 5.8, -12.6], color: STEEL },
];

/** Nobody takes it for a gun until it is too late. */
export const WELROD_MODEL: readonly WeaponBox[] = [
  { from: [-0.7, -5, -0.3], to: [0.7, 0.8, 1.9], color: BLACK_GRIP, part: WeaponPart.magazine },
  { from: [-0.75, -5.3, -0.4], to: [0.75, -4.7, 2], color: STEEL, part: WeaponPart.magazine },
  { from: [-1, 0.8, -16], to: [1, 2.8, 3], color: DARK },
  { from: [-1.04, 1, -15], to: [1.04, 2.6, -14.4], color: STEEL },
  { from: [-1.04, 1, -5.4], to: [1.04, 2.6, -4.8], color: STEEL },
  { from: [-0.4, 1.4, -16.1], to: [0.4, 2.2, -15.9], color: HOLES },
  // The knob that brings up the next round.
  { from: [-1.1, 0.7, 3], to: [1.1, 2.9, 5], color: STEEL, part: WeaponPart.bolt },
  { from: [-0.3, -1.2, -2.8], to: [0.3, -0.8, -0.2], color: STEEL },
  { from: [-0.3, -1.2, -3], to: [0.3, 0.8, -2.6], color: STEEL },
  ...smallSights(-15.4, 1.6, 2.8),
];

/** Turned from solid steel, every piece of it, when there was still time for that. */
export const MG34_MODEL: readonly WeaponBox[] = [
  { from: [-1, -3.2, 9], to: [1, 0.6, 16], color: BLACK_GRIP },
  { from: [-1.1, -5, 16], to: [1.1, 1.2, 22], color: BLACK_GRIP },
  { from: [-0.8, -5.2, -0.4], to: [0.8, -1.2, 2], color: BLACK_GRIP },
  { from: [-1.2, -1.6, -14], to: [1.2, 1.3, 9], color: DARK },
  { from: [-1.35, 1.3, -11], to: [1.35, 1.9, 0], color: STEEL, part: WeaponPart.hinged },
  { from: [1.2, -0.1, -6], to: [2.5, 0.6, -5], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [-0.3, -3.6, -3.8], to: [0.3, -3.2, 0], color: STEEL },
  { from: [-5.4, -4, -11], to: [-1.2, 0.2, -6.6], color: STEEL, part: WeaponPart.magazine },
  { from: [-5.6, -2.6, -10], to: [-5.4, -1, -7.4], color: BRIGHT_STEEL, part: WeaponPart.magazine },
  { from: [-2.2, 0.2, -10], to: [-1.2, 1.4, -7.6], color: BRASS, part: WeaponPart.magazine },
  // A round jacket with round holes.
  { from: [-0.95, -0.9, -40], to: [0.95, 1, -14], color: STEEL },
  { from: [-0.7, -1.1, -40], to: [0.7, 1.2, -14], color: STEEL },
  ...[-16, -19, -22, -25, -28, -31, -34, -37].flatMap((z): ModelBox[] => [
    { from: [-0.99, -0.4, z - 0.6], to: [0.99, 0.5, z + 0.6], color: HOLES },
    { from: [-0.4, 1.16, z - 0.6], to: [0.4, 1.24, z + 0.6], color: HOLES },
  ]),
  { from: [-0.5, -0.4, -43], to: [0.5, 0.6, -40], color: DARK },
  { from: [-0.9, -0.8, -46], to: [0.9, 1, -43], color: STEEL },
  { from: [-2.2, -7, -38], to: [-1.6, -0.8, -37], color: STEEL },
  { from: [1.6, -7, -38], to: [2.2, -0.8, -37], color: STEEL },
  { from: [-2.2, -1.5, -38.2], to: [2.2, -0.8, -36.8], color: STEEL },
  ...ironSights(-38, -12, 1.2),
];

/** A proper wooden stock, and a jacket as long as a forearm. */
export const BERETTA_38_MODEL: readonly WeaponBox[] = [
  { from: [-0.95, -5.6, 10], to: [0.95, -0.4, 18], color: WALNUT },
  { from: [-1, -5.7, 18], to: [1, -0.3, 18.7], color: STEEL },
  { from: [-0.9, -3.8, 2], to: [0.9, -0.4, 10], color: WALNUT },
  { from: [-0.95, -2, -13], to: [0.95, -0.2, 2], color: WALNUT },
  { from: [-0.95, -0.2, -13], to: [0.95, 1.5, 4], color: STEEL },
  { from: [0.95, 0.4, -5], to: [1.8, 1, -4.2], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [-0.3, -3.6, -4.4], to: [0.3, -3.2, 0.4], color: STEEL },
  { from: [-0.6, -11.6, -9.4], to: [0.6, -1.8, -6.6], color: DARK, part: WeaponPart.magazine },
  { from: [-0.65, -12, -9.5], to: [0.65, -11.6, -6.5], color: BRIGHT_STEEL, part: WeaponPart.magazine },
  { from: [-0.8, -0.4, -29], to: [0.8, 1.3, -13], color: STEEL },
  ...[-15, -17.6, -20.2, -22.8, -25.4].flatMap((z): ModelBox[] => [
    { from: [-0.86, 0, z - 0.8], to: [0.86, 0.8, z + 0.8], color: HOLES },
  ]),
  { from: [-0.6, -0.2, -32], to: [0.6, 1.1, -29], color: DARK },
  { from: [-0.4, 1, -31.4], to: [0.4, 1.2, -29.6], color: HOLES },
  ...ironSights(-28.4, -9, 1.2),
];

/** Half of its barrel is bare. The slide has a lever, and the grips are of brown bakelite. */
export const P38_MODEL: readonly WeaponBox[] = [
  { from: [-0.7, -4.4, 0.2], to: [0.7, 0.8, 2.3], color: "#51331f" },
  { from: [-0.45, -4.7, 0], to: [0.45, 0.9, 2.4], color: DARK },
  { from: [-0.4, -4.8, 0.4], to: [0.4, 0.4, 2], color: BRIGHT_STEEL, part: WeaponPart.magazine },
  { from: [-0.6, 0.6, -5.4], to: [0.6, 1.5, 2.4], color: DARK },
  { from: [-0.75, 1.5, -3.6], to: [0.75, 2.8, 3], color: STEEL, part: WeaponPart.bolt },
  { from: [-0.75, 1.4, -5.4], to: [-0.35, 2.4, -3.6], color: STEEL, part: WeaponPart.bolt },
  { from: [0.35, 1.4, -5.4], to: [0.75, 2.4, -3.6], color: STEEL, part: WeaponPart.bolt },
  { from: [-0.35, 1.5, -9.6], to: [0.35, 2.3, -3.6], color: DARK },
  { from: [0.72, 1.9, 1], to: [0.9, 2.5, 2.2], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [-0.3, 1.6, 3], to: [0.3, 2.8, 3.7], color: DARK },
  { from: [-0.3, -1, -2.8], to: [0.3, -0.6, 0], color: DARK },
  { from: [-0.3, -1, -3], to: [0.3, 0.7, -2.6], color: DARK },
  ...smallSights(-9.3, 1.8, 2.7),
];

/** Pipes, planks and pressed steel, and only the magazine is well made. */
export const VOLKSSTURMGEWEHR_MODEL: readonly WeaponBox[] = [
  { from: [-0.9, -5.6, 11], to: [0.9, -0.8, 20], color: PLAIN_PINE },
  { from: [-0.9, -3.6, 3], to: [0.9, -0.8, 11], color: PLAIN_PINE },
  { from: [-0.8, -4.6, -0.2], to: [0.8, -0.8, 2.2], color: PLAIN_PINE },
  { from: [-1.1, -1.6, -13], to: [1.1, 0.2, 3], color: STEEL },
  { from: [-0.9, 0.2, -13], to: [0.9, 1.7, 4], color: "#4b4e4f" },
  { from: [0.9, 0.5, -8], to: [1.9, 1.1, -7.2], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [-0.3, -3.2, -3.8], to: [0.3, -2.8, 0], color: STEEL },
  ...asPart(WeaponPart.magazine, [
    { from: [-0.75, -6.2, -11.6], to: [0.75, -1.5, -8.4], color: DARK },
    { from: [-0.75, -9.8, -12.4], to: [0.75, -6.2, -9.2], color: DARK },
    { from: [-0.75, -12.8, -13.6], to: [0.75, -9.8, -10.4], color: DARK },
  ]),
  // The sleeve that slides around the barrel, and a piece of wood to hold it by.
  { from: [-1.1, -0.5, -31], to: [1.1, 1.4, -13], color: "#4b4e4f" },
  { from: [-1, -2, -24], to: [1, -0.5, -13], color: PLAIN_PINE },
  ...[-18, -26].map((z): ModelBox => ({ from: [-1.14, -0.54, z], to: [1.14, 1.44, z + 0.5], color: HOLES })),
  { from: [-0.5, 0, -34], to: [0.5, 1, -31], color: DARK },
  ...ironSights(-30, -7, 1.3),
];

/** Its woods and its receiver are those of a rifle, and its muzzle those of something wilder. */
export const AVS_36_MODEL: readonly WeaponBox[] = [
  { from: [-1, -6.3, 12], to: [1, -0.5, 21], color: BIRCH },
  { from: [-1.05, -6.4, 21], to: [1.05, -0.4, 21.7], color: STEEL },
  { from: [-1, -4.8, 5], to: [1, -0.5, 12], color: BIRCH },
  { from: [-0.9, -3.6, 0], to: [0.9, -0.2, 5], color: "#7f5529" },
  { from: [-1.1, -2.2, -14], to: [1.1, 0.4, 0], color: BIRCH },
  { from: [-0.8, 0.4, -13], to: [0.8, 1.8, 3], color: STEEL },
  { from: [0.8, 0.8, -7], to: [1.7, 1.4, -6], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [-0.3, -3.8, -4], to: [0.3, -3.3, 1], color: STEEL },
  { from: [-0.75, -8.4, -11.6], to: [0.75, -2, -6.4], color: DARK, part: WeaponPart.magazine },
  { from: [-1, -1.7, -34], to: [1, 0.5, -14], color: BIRCH },
  { from: [-0.9, 0.5, -34], to: [0.9, 1.5, -13], color: "#7f5529" },
  { from: [-1.1, -1.8, -27], to: [1.1, 1.6, -26], color: STEEL },
  { from: [-0.45, 0.2, -44], to: [0.45, 1.1, -34], color: STEEL },
  // Air for the barrel, cut into the wood, and the largest muzzle brake of all.
  ...[-16.4, -18.8, -21.2, -23.6].map(
    (z): ModelBox => ({ from: [-0.94, 0.7, z], to: [0.94, 1.1, z + 1.4], color: HOLES }),
  ),
  { from: [-1, -0.4, -49], to: [1, 1.7, -44], color: DARK },
  ...[-45.6, -47.4].map((z): ModelBox => ({ from: [-1.05, 0, z], to: [1.05, 1.3, z + 0.7], color: HOLES })),
  ...ironSights(-42, 0.6, 1.1),
];

/** Short and thick, with a grip in front of its magazine. */
export const FEDOROV_MODEL: readonly WeaponBox[] = [
  { from: [-1, -6, 11], to: [1, -0.5, 19], color: WALNUT },
  { from: [-1.05, -6.1, 19], to: [1.05, -0.4, 19.7], color: STEEL },
  { from: [-0.95, -4.4, 3], to: [0.95, -0.4, 11], color: WALNUT },
  { from: [-1.1, -2, -10], to: [1.1, 0.3, 3], color: WALNUT },
  { from: [-0.95, 0.3, -11], to: [0.95, 1.8, 4], color: "#3d4144" },
  { from: [0.95, 0.7, -4], to: [1.9, 1.3, -3.2], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [-0.3, -3.8, -3.8], to: [0.3, -3.3, 1], color: STEEL },
  ...asPart(WeaponPart.magazine, [
    { from: [-0.8, -6, -10], to: [0.8, -1.8, -5.6], color: STEEL },
    { from: [-0.8, -9, -11], to: [0.8, -6, -6.6], color: STEEL },
    { from: [-0.85, -9.4, -11.2], to: [0.85, -9, -6.4], color: BRIGHT_STEEL },
  ]),
  { from: [-0.9, -6.2, -17.6], to: [0.9, -1.4, -14.4], color: WALNUT },
  { from: [-1.1, -1.6, -22], to: [1.1, 0.5, -10], color: WALNUT },
  { from: [-0.9, 0.5, -22], to: [0.9, 1.4, -11], color: "#3d4144" },
  { from: [-0.5, 0, -33], to: [0.5, 1, -22], color: STEEL },
  { from: [-0.75, -0.2, -26], to: [0.75, 1.2, -25], color: STEEL },
  ...ironSights(-32, 0, 1),
];

/** Bent out of one sheet. Not a splinter of wood is on it. */
export const PPS_43_MODEL: readonly WeaponBox[] = [
  { from: [-1.05, 1.5, 3], to: [-0.6, 2, 4], color: STEEL },
  { from: [-1.1, -0.2, 3], to: [-0.6, 0.5, 16], color: STEEL },
  { from: [0.6, -0.2, 3], to: [1.1, 0.5, 16], color: STEEL },
  { from: [-1.1, -4.4, 15.4], to: [1.1, 0.6, 16.2], color: STEEL },
  { from: [-0.7, -4.8, -0.2], to: [0.7, -0.8, 1.8], color: BLACK_GRIP },
  { from: [-0.95, -1, -11], to: [0.95, 1.6, 3.6], color: "#43474a" },
  { from: [0.95, 0.3, -4.4], to: [1.8, 0.9, -3.6], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [-0.3, -3.2, -3.6], to: [0.3, -2.8, 0], color: STEEL },
  { from: [-0.9, -2.8, -9.6], to: [0.9, -0.8, -6], color: STEEL },
  ...asPart(WeaponPart.magazine, [
    { from: [-0.6, -7, -9.2], to: [0.6, -1, -6.4], color: DARK },
    { from: [-0.6, -11.4, -10.2], to: [0.6, -7, -7.4], color: DARK },
  ]),
  { from: [-0.95, -0.8, -25], to: [0.95, 1.6, -11], color: "#43474a" },
  ...[-13.4, -16.4, -19.4, -22.4].map((z): ModelBox => ({ from: [-1, 0, z - 1], to: [1, 0.8, z + 1], color: HOLES })),
  { from: [-0.4, 0, -26.6], to: [0.4, 0.8, -25], color: DARK },
  // A strip bent around the muzzle, which keeps it down.
  { from: [-0.8, -0.8, -28], to: [0.8, -0.4, -25], color: STEEL },
  { from: [-0.8, -0.8, -28], to: [0.8, 1.4, -27.5], color: STEEL },
  { from: [-0.35, 0, -28.1], to: [0.35, 0.8, -27.4], color: HOLES },
  ...ironSights(-24.4, -7, 1.4),
];

/** The old gun without its water, its wheels and its shield. It is still heavier than anybody would like. */
export const MAXIM_TOKAREV_MODEL: readonly WeaponBox[] = [
  { from: [-1, -5.8, 13], to: [1, 0.2, 22], color: BIRCH },
  { from: [-0.9, -3.4, 8], to: [0.9, 0, 13], color: BIRCH },
  { from: [-0.8, -5.4, -0.4], to: [0.8, -2, 2.2], color: BIRCH },
  { from: [-1.6, -2.6, -14], to: [1.6, 1.4, 8], color: STEEL },
  { from: [-1.7, 1.4, -13], to: [1.7, 2, -1], color: DARK, part: WeaponPart.hinged },
  // The crank that beats on its right side.
  { from: [1.6, -1.8, -3], to: [2.4, 0.6, -1.6], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [1.6, 0, -1.8], to: [2.2, 0.6, 2], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [-0.3, -4, -3.6], to: [0.3, -3.6, 0], color: STEEL },
  ...asPart(WeaponPart.magazine, [
    { from: [-6.6, -7, -12.6], to: [-1.8, 0, -6], color: "#4b5a37" },
    { from: [-6.7, -1, -12.7], to: [-1.7, -0.4, -5.9], color: DARK },
    { from: [-4.4, 0, -10.6], to: [-1.5, 1.4, -8], color: "#cbbf9c" },
    { from: [-4.4, 1.4, -10.2], to: [-1.5, 1.7, -8.4], color: BRASS },
  ]),
  { from: [-1.1, -1.2, -36], to: [1.1, 1.2, -14], color: STEEL },
  ...[-17, -20.4, -23.8, -27.2, -30.6, -34].flatMap((z): ModelBox[] => [
    { from: [-1.15, -0.4, z - 0.9], to: [1.15, 0.5, z + 0.9], color: HOLES },
    { from: [-0.5, 1.16, z - 0.9], to: [0.5, 1.26, z + 0.9], color: HOLES },
  ]),
  { from: [-0.5, -0.5, -41], to: [0.5, 0.6, -36], color: DARK },
  { from: [-0.9, -0.8, -43], to: [0.9, 0.9, -41], color: STEEL },
  { from: [-2.3, -7, -34], to: [-1.7, -1, -33], color: STEEL },
  { from: [1.7, -7, -34], to: [2.3, -1, -33], color: STEEL },
  { from: [-2.3, -1.8, -34.2], to: [2.3, -1, -32.8], color: STEEL },
  ...ironSights(-34.6, 1.6, 1.3),
];

/** A drum that slides forward before every shot, and a ring for a lanyard. */
export const NAGANT_MODEL: readonly WeaponBox[] = [
  { from: [-0.65, -3.6, 0.8], to: [0.65, -0.6, 2.8], color: "#6b3f22" },
  { from: [-0.6, -4.6, 1.4], to: [0.6, -3.6, 3], color: "#6b3f22" },
  { from: [-0.25, -5.4, 1.8], to: [0.25, -4.6, 2.6], color: BRIGHT_STEEL },
  { from: [-0.6, -0.8, -0.4], to: [0.6, 1, 2.4], color: STEEL },
  { from: [-0.6, 0.2, -5.2], to: [0.6, 2.7, 1.8], color: STEEL },
  { from: [-0.3, 2, 1.6], to: [0.3, 3.2, 2.6], color: DARK },
  { from: [-1.2, 0.2, -4.6], to: [1.2, 2.3, -1.2], color: "#4b5054", part: WeaponPart.magazine },
  { from: [-1.25, 0.8, -4.4], to: [1.25, 1.1, -1.4], color: DARK, part: WeaponPart.magazine },
  { from: [-1.25, 1.5, -4.4], to: [1.25, 1.8, -1.4], color: DARK, part: WeaponPart.magazine },
  { from: [-0.4, 1.4, -11], to: [0.4, 2.3, -5.2], color: STEEL },
  { from: [-0.25, 0.7, -8.4], to: [0.25, 1.2, -5.2], color: BRIGHT_STEEL },
  { from: [-0.3, -1.4, -3.2], to: [0.3, -1, -0.2], color: STEEL },
  { from: [-0.3, -1.4, -3.4], to: [0.3, 0.4, -3], color: STEEL },
  { from: [0.5, 1.9, -0.6], to: [0.9, 2.7, 0.6], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  ...smallSights(-10.7, 0.8, 2.6),
];

/** What is left of a rifle once most of it has been sawn off. */
export const OBREZ_MODEL: readonly WeaponBox[] = [
  { from: [-0.85, -4.6, 1.4], to: [0.85, -1, 4.4], color: "#94602f" },
  { from: [-0.9, -3, 0], to: [0.9, -0.2, 3.4], color: "#94602f" },
  { from: [-0.86, -4.7, 3.6], to: [0.86, -2.4, 4.5], color: "#c39358" },
  { from: [-1.05, -2, -12], to: [1.05, 0.4, 0.4], color: "#94602f" },
  { from: [-0.75, 0.4, -9], to: [0.75, 1.7, 3], color: STEEL },
  { from: [-0.6, -4, -8], to: [0.6, -1.8, -3.6], color: STEEL },
  { from: [-0.3, -3.4, -3.2], to: [0.3, -3, 0.4], color: STEEL },
  { from: [-0.5, 0.6, -7.4], to: [0.5, 1.5, 0.2], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [0.4, 0.7, -0.6], to: [2.6, 1.3, 0.2], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [2.2, 0.5, -0.8], to: [3, 1.5, 0.4], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [-0.9, 0.4, -12], to: [0.9, 1.4, -9], color: "#7a4a22" },
  { from: [-1.1, -2.1, -10.8], to: [1.1, 1.5, -10], color: STEEL },
  { from: [-0.5, 0.2, -18], to: [0.5, 1.2, -12], color: STEEL },
  { from: [-0.45, 0.25, -18.2], to: [0.45, 1.15, -18], color: BRIGHT_STEEL },
  { from: [-0.22, 0.5, -18.3], to: [0.22, 0.9, -18.1], color: HOLES },
  ...smallSights(-17.6, 0.6, 1.2),
];
