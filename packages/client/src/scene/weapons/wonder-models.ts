import type { ModelBox } from "../solid/box-model.ts";
import { beadSight, ironSights } from "./sights.ts";
import { asPart, type WeaponBox, WeaponPart } from "./weapon-part.ts";

/** What people have built at night out of what lay about. Measured from the grip, in voxels of 2 cm. */

const STEEL = "#33363a";
const DARK = "#22252a";
const BRIGHT_STEEL = "#7d838b";
const COPPER = "#a8673c";
const BRASS = "#b08a3c";
const WOOD = "#7b5a36";
const DARK_WOOD = "#573d24";
const RED = "#9c3227";
const ROPE = "#b9a878";
const HAZARD = "#c9b83f";
const EDGE = "#b4bbbe";

/** The grip and the stock that most of these were given. */
const HANDLE: readonly ModelBox[] = [
  { from: [-0.8, -5, -0.4], to: [0.8, -1, 1.9], color: DARK_WOOD },
  { from: [-0.3, -3.2, -3.6], to: [0.3, -2.8, -0.2], color: STEEL },
  { from: [-0.9, -3.8, 5], to: [0.9, -0.4, 14], color: WOOD },
  { from: [-1, -5, 14], to: [1, -0.2, 16], color: WOOD },
];

/** Pipes around a tank, and a small flame that never goes out. */
export const FLAMETHROWER_MODEL: readonly WeaponBox[] = [
  ...HANDLE,
  { from: [-1.2, -1.4, -10], to: [1.2, 1.4, 5], color: STEEL },
  { from: [-0.6, 1.4, -8], to: [0.6, 2, 3], color: COPPER },
  { from: [1.2, -0.4, -7], to: [2, 0.4, 2], color: COPPER },
  ...asPart(WeaponPart.magazine, [
    { from: [-1.8, -8, -12], to: [1.8, -1.6, -5.4], color: RED },
    { from: [-1.4, -8.8, -11.4], to: [1.4, -8, -6], color: "#6d221a" },
    { from: [-1.86, -4.6, -12.1], to: [1.86, -3.6, -5.3], color: HAZARD },
    { from: [-0.5, -1.8, -9.4], to: [0.5, -1.2, -8], color: BRASS },
  ]),
  { from: [1.4, 0.8, -4], to: [2.6, 2, -2.8], color: RED, part: WeaponPart.bolt },
  { from: [-0.8, -0.7, -34], to: [0.8, 0.9, -10], color: STEEL },
  ...[-14, -18, -22, -26].map((z): ModelBox => ({ from: [-1.1, -1, z], to: [1.1, 1.2, z + 1.2], color: DARK })),
  { from: [-0.35, -1.7, -33], to: [0.35, -1.1, -10], color: COPPER },
  { from: [-1.5, -1.4, -37], to: [1.5, 1.6, -34], color: DARK },
  { from: [-1, -0.9, -38], to: [1, 1.1, -37], color: "#14150f" },
  { from: [-0.4, -2.3, -37.6], to: [0.4, -1.4, -36], color: "#ff9a3a" },
  ...beadSight(-33, -8, 1.6),
];

/** The coil of a tram, two glass bulbs and a fork. */
export const ARC_LAMP_MODEL: readonly WeaponBox[] = [
  ...HANDLE,
  { from: [-1.3, -1.6, -12], to: [1.3, 1.3, 5], color: DARK_WOOD },
  { from: [-1.36, -1, -10], to: [1.36, -0.4, 4], color: BRASS },
  // The coil.
  ...[-13.5, -15.2, -16.9, -18.6, -20.3, -22].map(
    (z): ModelBox => ({ from: [-1.7, -1.7, z], to: [1.7, 1.5, z + 1], color: COPPER }),
  ),
  { from: [-1.1, -1.1, -24], to: [1.1, 0.9, -12], color: "#ddd6c0" },
  ...asPart(WeaponPart.magazine, [
    { from: [-1.5, -7, -10.4], to: [1.5, -1.6, -5.6], color: "#3a4c57" },
    { from: [-1.1, -6.2, -10.6], to: [1.1, -2.6, -5.4], color: "#8fd8ff" },
    { from: [-1.6, -7.6, -10.6], to: [1.6, -7, -5.4], color: BRASS },
  ]),
  { from: [-2.4, 0.4, -5], to: [-1.3, 1, -4.2], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  // The fork between whose ends it cracks.
  { from: [-2, -0.7, -34], to: [-1.4, 0.3, -24], color: BRIGHT_STEEL },
  { from: [1.4, -0.7, -34], to: [2, 0.3, -24], color: BRIGHT_STEEL },
  { from: [-2, -0.7, -25], to: [2, 0.3, -24], color: BRIGHT_STEEL },
  { from: [-2.3, -1, -36], to: [-1.1, 0.6, -34], color: "#bfeaff" },
  { from: [1.1, -1, -36], to: [2.3, 0.6, -34], color: "#bfeaff" },
  ...ironSights(-23.4, 0, 1.4),
];

/** The heart of a cold store, with a funnel. */
export const ICEBOX_MODEL: readonly WeaponBox[] = [
  ...HANDLE,
  { from: [-1.8, -2, -13], to: [1.8, 1.6, 5], color: "#c9d6d8" },
  { from: [-1.86, -0.6, -12], to: [1.86, 0.2, 4], color: "#6f8f9a" },
  { from: [-1.3, 1.6, -10], to: [1.3, 2, 2], color: BRIGHT_STEEL },
  ...asPart(WeaponPart.magazine, [
    { from: [-2, -7.4, -12], to: [2, -2, -6], color: "#7fc4d8" },
    { from: [-1.4, -6.8, -12.2], to: [1.4, -3, -5.8], color: "#d9f4ff" },
    { from: [-2.1, -8, -12.2], to: [2.1, -7.4, -5.8], color: BRIGHT_STEEL },
  ]),
  { from: [1.8, 0.4, -4], to: [2.8, 1.2, -3], color: RED, part: WeaponPart.bolt },
  { from: [-1, -1, -24], to: [1, 0.9, -13], color: "#a9b8bc" },
  ...[-15, -17.6, -20.2].map((z): ModelBox => ({ from: [-1.4, -1.4, z], to: [1.4, 1.3, z + 0.8], color: "#d9f4ff" })),
  { from: [-1.6, -1.6, -27], to: [1.6, 1.5, -24], color: "#c9d6d8" },
  { from: [-2.4, -2.3, -30], to: [2.4, 2.2, -27], color: "#c9d6d8" },
  { from: [-1.9, -1.8, -30.2], to: [1.9, 1.7, -29.9], color: "#2a3a42" },
  // Icicles.
  { from: [-2.2, -4, -29], to: [-1.7, -2.3, -28.4], color: "#d9f4ff" },
  { from: [-0.3, -3.6, -29.4], to: [0.2, -2.3, -28.8], color: "#d9f4ff" },
  { from: [1.4, -4.4, -28.6], to: [1.9, -2.3, -28], color: "#d9f4ff" },
  ...beadSight(-26.4, -9, 1.8),
];

/** The smallest bell of the church, and a hammer behind it. */
export const THUNDER_BELL_MODEL: readonly WeaponBox[] = [
  ...HANDLE,
  { from: [-1.4, -1.6, -13], to: [1.4, 1.2, 5], color: DARK_WOOD },
  { from: [-1.5, -1.8, -11], to: [1.5, 1.4, -9.6], color: STEEL },
  { from: [-1.5, -1.8, -3], to: [1.5, 1.4, -1.6], color: STEEL },
  ...asPart(WeaponPart.magazine, [
    { from: [-1.7, -5.4, -9], to: [1.7, -1.7, -4], color: STEEL },
    { from: [-1.2, -5.8, -8.4], to: [1.2, -5.4, -4.6], color: BRASS },
  ]),
  { from: [-0.5, 1.2, -10], to: [0.5, 2.2, 2], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [-1, 1, 0], to: [1, 2.8, 2.6], color: STEEL, part: WeaponPart.bolt },
  // The bell opens to the front.
  { from: [-1.6, -1.7, -16], to: [1.6, 1.4, -13], color: BRASS },
  { from: [-2.6, -2.7, -20], to: [2.6, 2.3, -16], color: BRASS },
  { from: [-3.1, -3.3, -25], to: [3.1, 2.4, -20], color: BRASS },
  { from: [-3.7, -4, -28], to: [3.7, 2.5, -25], color: "#c79a3e" },
  { from: [-4.3, -4.6, -29.4], to: [4.3, 2.6, -28], color: "#d8ae52" },
  { from: [-3.4, -3.8, -29.6], to: [3.4, 2, -29.3], color: "#2b2210" },
  { from: [-0.8, -1.6, -30.4], to: [0.8, 0, -29.5], color: STEEL },
  { from: [-3.15, -1.2, -23.6], to: [3.15, -0.6, -22.8], color: "#7d6426" },
  ...beadSight(-27.6, -8, 2.4),
];

/** Belts of nails, and the lung of a pump that drives them. */
export const NAILER_MODEL: readonly WeaponBox[] = [
  ...HANDLE,
  { from: [-1.4, -1.7, -14], to: [1.4, 1.5, 5], color: "#4e6a72" },
  { from: [-1.46, -1, -12], to: [1.46, -0.2, 3], color: "#d7cfa8" },
  { from: [1.4, 0.4, -6], to: [2.4, 1, -5], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  // A flask with the pressure, on the left.
  { from: [-3.8, -1.6, -11], to: [-1.4, 1, -1], color: COPPER },
  { from: [-3.2, -1, -1], to: [-2, 0.4, 0.6], color: BRASS },
  { from: [-3.9, -0.7, -9], to: [-3.7, 0.3, -7.4], color: "#ddd6c0" },
  ...asPart(WeaponPart.magazine, [
    { from: [-1, -8.6, -12], to: [1, -1.7, -6], color: WOOD },
    ...[-7.6, -6, -4.4, -2.8].map(
      (y): ModelBox => ({ from: [-1.2, y, -12.3], to: [1.2, y + 0.6, -5.7], color: BRIGHT_STEEL }),
    ),
  ]),
  { from: [-0.9, -0.8, -26], to: [0.9, 0.9, -14], color: STEEL },
  { from: [-1.1, -1, -28], to: [1.1, 1.1, -26], color: BRASS },
  // The next three nails look out already.
  { from: [-0.6, 0, -30], to: [-0.3, 0.3, -28], color: EDGE },
  { from: [0.3, 0, -30], to: [0.6, 0.3, -28], color: EDGE },
  { from: [-0.15, -0.6, -30.6], to: [0.15, -0.3, -28], color: EDGE },
  ...ironSights(-25, -1, 1.2),
];

/** A stovepipe and a crank, for vegetables. */
export const TURNIP_GUN_MODEL: readonly WeaponBox[] = [
  ...HANDLE,
  { from: [-1.7, -2, -9], to: [1.7, 1.4, 5], color: WOOD },
  { from: [-1.8, -2.1, -7], to: [1.8, 1.5, -6], color: STEEL },
  { from: [-1.8, -2.1, 2], to: [1.8, 1.5, 3], color: STEEL },
  // The drum with the next six, whose leaves look out.
  ...asPart(WeaponPart.magazine, [
    { from: [-4, -7.4, -15], to: [4, -0.6, -9], color: DARK_WOOD },
    { from: [-3, -8.4, -15], to: [3, 0.4, -9], color: DARK_WOOD },
    { from: [-4.1, -4.4, -15.2], to: [4.1, -3.6, -8.8], color: STEEL },
    { from: [-3.6, -6.4, -15.6], to: [-1.2, -4.6, -15], color: "#d9cfe0" },
    { from: [1.2, -6.4, -15.6], to: [3.6, -4.6, -15], color: "#d9cfe0" },
    { from: [-1.2, -8, -15.6], to: [1.2, -6.2, -15], color: "#b06a9a" },
    { from: [-3.4, -4.8, -16.2], to: [-1.6, -4, -15.4], color: "#5b8f3a" },
    { from: [1.6, -4.8, -16.2], to: [3.4, -4, -15.4], color: "#5b8f3a" },
  ]),
  { from: [1.7, -0.6, -2], to: [3.6, 0, -1.4], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [3, -2, -2], to: [3.6, 0, -1.4], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  { from: [-1.8, -1.9, -31], to: [1.8, 1.7, -9], color: "#4a4d50" },
  ...[-14, -20, -26].map((z): ModelBox => ({ from: [-2, -2.1, z], to: [2, 1.9, z + 1], color: DARK })),
  { from: [-2.4, -2.5, -33], to: [2.4, 2.2, -31], color: DARK },
  { from: [-1.7, -1.8, -33.2], to: [1.7, 1.5, -32.9], color: "#14150f" },
  ...beadSight(-30.4, -7, 2),
];

/** The mill's own blades, one after the other, out of a slit. */
export const SAWMILL_MODEL: readonly WeaponBox[] = [
  ...HANDLE,
  { from: [-1.3, -1.6, -8], to: [1.3, 1.5, 5], color: STEEL },
  { from: [-5.4, -0.9, -26], to: [5.4, 0.1, -8], color: WOOD },
  { from: [-5.4, 0.9, -26], to: [5.4, 1.6, -8], color: WOOD },
  { from: [-5.6, -0.9, -24], to: [-4.6, 1.6, -9], color: STEEL },
  { from: [4.6, -0.9, -24], to: [5.6, 1.6, -9], color: STEEL },
  // The next blade lies in the slit.
  { from: [-3.6, 0.3, -30], to: [3.6, 0.7, -17], color: EDGE },
  { from: [-2.4, 0.28, -31.4], to: [2.4, 0.72, -30], color: EDGE },
  ...[-3.2, -1.6, 0, 1.6, 3.2].map(
    (x): ModelBox => ({ from: [x - 0.3, 0.3, -31.8], to: [x + 0.3, 0.7, -30], color: "#dfe4e6" }),
  ),
  { from: [-0.9, 0.2, -24], to: [0.9, 0.8, -22], color: BRASS },
  ...asPart(WeaponPart.magazine, [
    { from: [-3.4, -4.6, -21], to: [3.4, -0.9, -11], color: DARK_WOOD },
    ...[-4.2, -3.2, -2.2].map((y): ModelBox => ({ from: [-3.8, y, -21.4], to: [3.8, y + 0.4, -10.6], color: EDGE })),
  ]),
  { from: [1.3, 0.2, -4], to: [2.6, 0.8, -3], color: RED, part: WeaponPart.bolt },
  { from: [-1.5, 1.6, -20], to: [1.5, 2, -10], color: STEEL },
  ...beadSight(-25.4, -7, 1.6),
];

/** The breech of an eighty-eight, with less than a metre of its barrel left. It rests on the shoulder. */
export const POCKET_88_MODEL: readonly WeaponBox[] = [
  { from: [-3, 0.4, -8], to: [3, 6, 16], color: "#6b6a55" },
  { from: [-3.4, 0, 12], to: [3.4, 6.4, 19], color: "#56553f" },
  { from: [-1.4, 1.6, 18.8], to: [1.4, 4.8, 19.4], color: "#14150f" },
  { from: [3.2, 1.4, 13], to: [4.8, 2.6, 15], color: BRIGHT_STEEL },
  { from: [-2.4, 0.8, -26], to: [2.4, 5.6, -8], color: "#6b6a55" },
  { from: [-2.8, 0.5, -20], to: [2.8, 5.9, -18], color: "#56553f" },
  // The muzzle brake.
  { from: [-3, 0.2, -31], to: [3, 6.2, -26], color: "#56553f" },
  { from: [-3.1, 1.6, -29.8], to: [3.1, 4.6, -28.6], color: "#14150f" },
  { from: [-1.9, 1.3, -31.2], to: [1.9, 5.1, -30.9], color: "#14150f" },
  // Rings, for as many as nobody has counted.
  ...[-12, -13.6, -15.2].map((z): ModelBox => ({ from: [-2.5, 0.7, z], to: [2.5, 5.7, z + 0.7], color: "#e6e0c8" })),
  { from: [-0.8, -4, -1.2], to: [0.8, 0.6, 1.2], color: DARK_WOOD },
  { from: [-1, -6, 10], to: [1, 0.4, 14], color: DARK_WOOD },
  { from: [-1.6, -0.8, -16], to: [1.6, 0.8, -13], color: ROPE },
  { from: [-1.6, -0.8, 4], to: [1.6, 0.6, 7], color: ROPE },
  { from: [-5.2, 4.4, -18], to: [-2.4, 4.8, -17], color: STEEL },
  { from: [-5.2, 4.6, -18], to: [-4.8, 6, -17.6], color: STEEL },
];

/** A bottle that lies on its side, with a lever at the neck and a towel around it. */
export const CHAMPAGNE_MODEL: readonly WeaponBox[] = [
  ...HANDLE,
  { from: [-1.2, -1.6, -8], to: [1.2, 0.4, 5], color: DARK_WOOD },
  ...asPart(WeaponPart.magazine, [
    { from: [-2.6, -2, -20], to: [2.6, 2.6, -6], color: "#1f4a2c" },
    { from: [-2.2, -2.4, -19], to: [2.2, 3, -7], color: "#1f4a2c" },
    { from: [-2.7, -0.8, -17], to: [2.7, 1.6, -11], color: "#efe3bd" },
    { from: [-2.75, 0.1, -15.6], to: [2.75, 0.7, -12.4], color: RED },
    { from: [-1.6, -1.1, -24], to: [1.6, 1.8, -20], color: "#1f4a2c" },
    { from: [-1, -0.6, -31], to: [1, 1.3, -24], color: "#1f4a2c" },
    { from: [-1.15, -0.8, -30], to: [1.15, 1.5, -25.4], color: BRASS },
  ]),
  { from: [-0.8, -0.4, -33], to: [0.8, 1.1, -31], color: "#c9a46a" },
  { from: [-3, -2.6, -9.6], to: [3, 3.1, -7.4], color: "#e9e4d6" },
  { from: [1.8, -4.4, -9.4], to: [3.1, -2.4, -7.6], color: "#e9e4d6" },
  { from: [1.1, 1.3, -29], to: [1.7, 2, -22], color: BRIGHT_STEEL, part: WeaponPart.bolt },
  ...beadSight(-30, -8, 3),
];

/** Its last owner swung it for a long time. It is still warm. */
export const SCYTHE_MODEL: readonly WeaponBox[] = [
  { from: [-0.6, -12, -0.8], to: [0.6, 28, 0.8], color: "#3a3128" },
  { from: [-0.8, 4, -0.95], to: [0.8, 8, 0.95], color: "#6d2a22" },
  { from: [-0.6, 12, 0.8], to: [0.6, 13.4, 4], color: "#3a3128" },
  { from: [-0.9, 26, -1.4], to: [0.9, 30, 1.2], color: STEEL },
  // The blade reaches ahead and bends down.
  { from: [-0.35, 27.6, -8], to: [0.35, 31, -1.4], color: "#5a6064" },
  { from: [-0.35, 26.6, -14], to: [0.35, 30, -8], color: "#5a6064" },
  { from: [-0.35, 24.8, -19], to: [0.35, 28, -14], color: "#5a6064" },
  { from: [-0.3, 22.6, -23], to: [0.3, 25.6, -19], color: "#5a6064" },
  { from: [-0.18, 27, -8], to: [0.18, 27.7, -1.4], color: "#bfeed0" },
  { from: [-0.18, 25.9, -14], to: [0.18, 26.7, -8], color: "#bfeed0" },
  { from: [-0.18, 24, -19], to: [0.18, 24.9, -14], color: "#bfeed0" },
  { from: [-0.18, 21.2, -24.4], to: [0.18, 22.7, -19], color: "#bfeed0" },
];

/** A searchlight with a lens that somebody ground for far too long. */
export const MOONBEAM_MODEL: readonly WeaponBox[] = [
  ...HANDLE,
  { from: [-1.5, -1.7, -11], to: [1.5, 1.4, 5], color: "#4b5261" },
  { from: [-1.56, 0, -10], to: [1.56, 0.6, 4], color: "#c8cbe0" },
  ...asPart(WeaponPart.magazine, [
    { from: [-1.6, -7, -10], to: [1.6, -1.7, -5], color: "#4b5261" },
    { from: [-1.7, -5.8, -9], to: [1.7, -2.8, -6], color: "#dfe2ff" },
    { from: [-1.2, -7.6, -9.4], to: [1.2, -7, -5.6], color: BRASS },
  ]),
  { from: [1.5, 0.6, -5], to: [2.6, 1.2, -4], color: BRASS, part: WeaponPart.bolt },
  { from: [-2, -2.1, -16], to: [2, 1.8, -11], color: "#3c4250" },
  { from: [-2.8, -2.9, -21], to: [2.8, 2.3, -16], color: "#3c4250" },
  { from: [-3.3, -3.4, -24], to: [3.3, 2.5, -21], color: "#4b5261" },
  { from: [-2.7, -2.8, -24.3], to: [2.7, 2, -23.9], color: "#eef0ff" },
  { from: [-1.2, -1.4, -24.5], to: [1.2, 0.8, -24.2], color: "#ffffff" },
  // The shutters stand open.
  { from: [-3.9, -3, -27], to: [-3.4, 2.2, -22], color: DARK },
  { from: [3.4, -3, -27], to: [3.9, 2.2, -22], color: DARK },
  ...ironSights(-22.6, -2, 2),
];

/** Somebody has bolted a barrel to an office typewriter. The keys still move. */
export const TYPEWRITER_MODEL: readonly WeaponBox[] = [
  ...HANDLE,
  { from: [-3.4, -2, -11], to: [3.4, 0.6, 4], color: "#1c1e21" },
  { from: [-3, 0.6, -11], to: [3, 2.2, -4.6], color: "#26292d" },
  { from: [-3.46, -1, -10], to: [3.46, -0.6, 3], color: BRASS },
  // Four rows of keys, each a little higher than the one before.
  ...[0, 1, 2, 3].flatMap((row): ModelBox[] =>
    [-2.6, -1.5, -0.4, 0.7, 1.8].map((x) => ({
      from: [x, 0.6 + row * 0.3, 2.4 - row * 1.7],
      to: [x + 0.8, 1.1 + row * 0.3, 3.2 - row * 1.7],
      color: "#e9e2cc",
    })),
  ),
  // The roller, and a letter that nobody wants to get.
  { from: [-4.6, 2, -9], to: [4.6, 3.4, -7.4], color: DARK, part: WeaponPart.bolt },
  { from: [-2.6, 3.2, -8.2], to: [2.6, 7, -7.8], color: "#efe8d2" },
  { from: [-1.8, 5.6, -7.8], to: [1.8, 6, -7.7], color: DARK },
  { from: [-1.8, 4.6, -7.8], to: [0.8, 5, -7.7], color: DARK },
  { from: [4.6, 2.2, -8.8], to: [6.6, 2.8, -8.2], color: BRIGHT_STEEL },
  ...asPart(WeaponPart.magazine, [
    { from: [-1, -8, -9.6], to: [1, -2, -6.4], color: STEEL },
    { from: [-1.06, -7, -9.7], to: [1.06, -6.4, -6.3], color: BRASS },
  ]),
  { from: [-0.9, -1.2, -26], to: [0.9, 0.6, -11], color: STEEL },
  ...[-14, -17, -20, -23].map((z): ModelBox => ({ from: [-1.2, -1.5, z], to: [1.2, 0.9, z + 1], color: DARK })),
  ...beadSight(-25, -10, 1.6),
];
