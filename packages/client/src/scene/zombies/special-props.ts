import type { ModelBox } from "../solid/box-model.ts";

/** What the common and the special dead carry, wear or have become. Measured as in zombie-props.ts. */

const IRON = { light: "#7a7d74", dark: "#45463f", rust: "#7c4a2c", black: "#26261f" } as const;
const OAK = { light: "#7b5a36", dark: "#573d24" } as const;
const WOOD = { light: "#8a6238", dark: "#573d24" } as const;
const DROWNED = { skin: "#5f8a86", dark: "#3f6663", weed: "#3c5a2e" } as const;
const LEATHER = "#5c4129";
const BRASS = "#a8883e";
const COPPER = "#a8673c";
const RED = "#8f2f26";
const SILK = "#c9c6b2";
const BLACK_SILK = "#17161c";
const GLOWS = "#ffffff";
/** The tip of whatever is held in a hand points away from the arm, which hangs down. */
const HAND = -8;

export const SPECIAL_PROPS = {
  /** For the turn of the year. */
  partyHat: [
    { from: [-2, 5, -2], to: [2, 6.6, 2], color: "#b4342a" },
    { from: [-1.5, 6.6, -1.5], to: [1.5, 8.2, 1.5], color: "#d8c66a" },
    { from: [-1, 8.2, -1], to: [1, 9.8, 1], color: "#b4342a" },
    { from: [-0.5, 9.8, -0.5], to: [0.5, 11.2, 0.5], color: "#d8c66a" },
    { from: [-0.9, 11, -0.9], to: [0.9, 12.4, 0.9], color: "#e6e0cc" },
    { from: [-2.12, 0.2, -0.3], to: [-1.98, 5.2, 0.1], color: IRON.black },
    { from: [1.98, 0.2, -0.3], to: [2.12, 5.2, 0.1], color: IRON.black },
  ],
  topHat: [
    { from: [-3.2, 5, -3.2], to: [3.2, 5.6, 3.2], color: "#17161c" },
    { from: [-2.2, 5.6, -2.2], to: [2.2, 10.6, 2.2], color: "#1f1e26" },
    { from: [-2.3, 5.6, -2.3], to: [2.3, 6.6, 2.3], color: "#6d2a22" },
  ],
  headband: [
    { from: [-2.2, 4.4, -2.2], to: [2.2, 5.1, 2.2], color: BRASS },
    { from: [0.8, 5, -2.3], to: [1.6, 10.6, -1.5], color: "#e6e0cc" },
    { from: [1.2, 7, -2.1], to: [2.8, 11.6, -1.7], color: "#c9c2a8" },
  ],
  /** Of whoever carries the luggage. */
  pillbox: [
    { from: [-1.9, 5.2, -1.9], to: [2.1, 7.4, 2.1], color: "#7a2230" },
    { from: [-2, 5.1, -2], to: [2.2, 5.7, 2.2], color: BRASS },
    { from: [-2.14, 0.4, -0.8], to: [-1.98, 5.4, -0.3], color: IRON.black },
    { from: [1.98, 0.4, -0.8], to: [2.14, 5.4, -0.3], color: IRON.black },
  ],
  /** Somebody in there would like to get out. */
  trunk: [
    { from: [-5.2, -1, 2.3], to: [5.2, 12.4, 8.4], color: "#5f3d26" },
    { from: [-5.5, 8.4, 2.2], to: [5.5, 9.2, 8.7], color: "#26190f" },
    ...[-5.6, 4.2].flatMap((x): ModelBox[] =>
      [-1.2, 11].map((y) => ({ from: [x, y, 6.9], to: [x + 1.4, y + 1.5, 8.7], color: BRASS })),
    ),
    ...[-3, 1.8].map((x): ModelBox => ({ from: [x, -1.2, 2.2], to: [x + 1.2, 12.6, 8.65], color: "#7d5636" })),
    { from: [-0.9, 7.6, 8.4], to: [0.9, 9.6, 8.9], color: BRASS },
    // Where it has been.
    { from: [-1.2, 3.4, 8.4], to: [1.4, 5.4, 8.75], color: "#3e6f7a" },
    { from: [3.2, 2, 8.4], to: [4.8, 4.2, 8.7], color: "#c9b83f" },
    { from: [-4.9, 4.6, 8.4], to: [-3.2, 6.4, 8.7], color: "#c9c2a8" },
    // Fingers under the lid.
    ...[-4.6, -3.7, 3.4, 4.2].map((x): ModelBox => ({ from: [x, 7.4, 8.3], to: [x + 0.55, 9, 9.2], color: "#8e9a72" })),
    { from: [-2.7, 1, -2.35], to: [-1.9, 10.2, 2.4], color: LEATHER },
    { from: [1.9, 1, -2.35], to: [2.7, 10.2, 2.4], color: LEATHER },
  ],
  /** Against the light. Somebody has painted eyes on it. */
  sleepMask: [
    { from: [-2.15, 2.6, -2.45], to: [2.15, 4.5, -1.9], color: "#2f3a56" },
    { from: [-2.2, 3.2, -2.2], to: [2.2, 3.8, 2.2], color: "#232b40" },
    { from: [-1.7, 2.9, -2.55], to: [-0.3, 4.1, -2.4], color: "#e6e0cc" },
    { from: [0.3, 2.9, -2.55], to: [1.7, 4.1, -2.4], color: "#e6e0cc" },
    { from: [-1.2, 3.2, -2.65], to: [-0.7, 3.8, -2.5], color: "#14120e" },
    { from: [0.7, 3.2, -2.65], to: [1.2, 3.8, -2.5], color: "#14120e" },
  ],
  /** Do not disturb. */
  doorSign: [
    { from: [-0.9, 6.4, -2.5], to: [-0.6, 10.2, -2.2], color: "#b9a878" },
    { from: [0.6, 6.4, -2.5], to: [0.9, 10.2, -2.2], color: "#b9a878" },
    { from: [-1.9, 2.4, -2.7], to: [1.9, 6.8, -2.3], color: "#9c3227" },
    { from: [-1.4, 5.4, -2.8], to: [1.4, 5.9, -2.6], color: "#e6e0cc" },
    { from: [-1.1, 4.4, -2.8], to: [1.1, 4.9, -2.6], color: "#e6e0cc" },
    { from: [-1.4, 3.4, -2.8], to: [1.4, 3.9, -2.6], color: "#e6e0cc" },
  ],
  /** Taken from somebody who no longer needs it. */
  borrowedHelmet: [
    { from: [-2.4, 4.6, -2.4], to: [2.4, 7, 2.4], color: "#5b6244" },
    { from: [-2.8, 4.2, -2.9], to: [2.8, 4.9, 2.8], color: "#4d5439" },
    { from: [-2.14, 0.4, -0.8], to: [-1.98, 4.6, -0.3], color: "#3a3324" },
    { from: [1.98, 0.4, -0.8], to: [2.14, 4.6, -0.3], color: "#3a3324" },
  ],
  belly: [
    { from: [-4.6, -1.4, -4.4], to: [4.6, 7, 2.4], color: DROWNED.skin },
    { from: [-3.8, -2.2, -3.6], to: [3.8, -1.4, 2], color: DROWNED.dark },
    { from: [-4.1, 7, -3.4], to: [4.1, 9, 2.3], color: DROWNED.skin },
    { from: [-4.9, 2.4, -2.6], to: [-4.5, 6.4, 1.4], color: DROWNED.dark },
    // Weeds that have caught on it.
    { from: [-4.4, 7.6, -4.6], to: [-3.4, -1, -4.3], color: DROWNED.weed },
    { from: [2.4, 9.2, -3.7], to: [3.2, 2, -4.6], color: DROWNED.weed },
    { from: [3.4, 9.4, -2], to: [4.8, 8.8, 2.6], color: DROWNED.weed },
  ],
  /** It glows through the skin where that is thin. */
  bile: [
    { from: [-2.6, 0.4, -4.75], to: [2.4, 4.8, -4.35], color: "#ffffff" },
    { from: [-3.7, 2.2, -4.6], to: [-2.9, 3.6, -4.3], color: "#ffffff" },
    { from: [2.9, -0.4, -4.6], to: [3.6, 1.2, -4.3], color: "#ffffff" },
  ],
  siren: [
    { from: [-2.6, 1.6, 2], to: [2.6, 9.6, 4.6], color: "#57523f" },
    { from: [-1.6, 9.6, 2.4], to: [1.6, 11, 4.4], color: IRON.dark },
    { from: [-2.8, 11, 1.4], to: [2.8, 15.4, 5.6], color: RED },
    { from: [-3.4, 12, 0.8], to: [-2.8, 14.6, 6.2], color: IRON.black },
    { from: [2.8, 12, 0.8], to: [3.4, 14.6, 6.2], color: IRON.black },
    { from: [-2.1, 12, 0.7], to: [2.1, 14.4, 1.4], color: IRON.black },
    { from: [3.4, 12.8, 2.8], to: [5.4, 13.6, 3.6], color: BRASS },
    { from: [4.8, 10.4, 2.8], to: [5.4, 13.6, 3.6], color: BRASS },
    // The straps, and the armband of a warden.
    { from: [-2.6, 1, -2.3], to: [-1.7, 10.2, 2.4], color: IRON.black },
    { from: [1.7, 1, -2.3], to: [2.6, 10.2, 2.4], color: IRON.black },
  ],
  sirenLamp: [{ from: [-0.9, 15.4, 2.6], to: [0.9, 17, 4.4], color: "#ffffff" }],
  chute: [
    { from: [-3.4, 7, 2], to: [3.4, 10.4, 3.6], color: "#5d5e44" },
    { from: [-5.6, 5, 3.4], to: [5.6, 9.6, 4.2], color: SILK },
    { from: [-6.6, -1.5, 4.2], to: [-1, 6.4, 4.8], color: SILK },
    { from: [-0.4, -5, 4.4], to: [5.8, 6, 5], color: "#b9b5a0" },
    { from: [-5, -8.5, 5], to: [-2.2, -1, 5.5], color: "#b9b5a0" },
    { from: [2, -10, 5.2], to: [4.4, -4, 5.7], color: SILK },
    { from: [-2.4, 1, -2.35], to: [-1.8, 10.2, 2.2], color: "#3a3a2a" },
    { from: [1.8, 1, -2.35], to: [2.4, 10.2, 2.2], color: "#3a3a2a" },
  ],
  /** Hangs on the hips, and stands as high as the one behind it. */
  door: [
    { from: [-8, -8.5, -9.6], to: [8, 19, -8.4], color: OAK.light },
    ...[-5, -1.7, 1.7, 5].map((x): ModelBox => ({ from: [x, -8.5, -9.75], to: [x + 0.35, 19, -8.3], color: OAK.dark })),
    { from: [-8.1, -4.5, -10], to: [8.1, -2.5, -8.2], color: OAK.dark },
    { from: [-8.1, 13, -10], to: [8.1, 15, -8.2], color: OAK.dark },
    { from: [-8.2, -4.2, -10.2], to: [-3, -2.8, -9.8], color: IRON.black },
    { from: [-8.2, 13.3, -10.2], to: [-3, 14.7, -9.8], color: IRON.black },
    { from: [5.8, 3.6, -10.6], to: [7, 5, -9.6], color: BRASS },
    // The number of the room.
    { from: [-2.2, 9.4, -10.1], to: [2.2, 12, -9.6], color: BRASS },
    { from: [-1.4, 9.9, -10.25], to: [-0.9, 11.5, -9.9], color: IRON.black },
    { from: [0, 9.9, -10.25], to: [1.4, 10.3, -9.9], color: IRON.black },
    { from: [0, 10.6, -10.25], to: [1.4, 10.9, -9.9], color: IRON.black },
    { from: [0, 11.2, -10.25], to: [1.4, 11.5, -9.9], color: IRON.black },
    { from: [1, 9.9, -10.25], to: [1.4, 11.5, -9.9], color: IRON.black },
  ],
  /** Of the sort that was forged for people who dug towards each other. */
  breastplate: [
    { from: [-4, 1.6, -4.4], to: [4, 10.4, -2.6], color: IRON.light },
    { from: [-3.4, 7, -4.8], to: [3.4, 10, -4.3], color: IRON.dark },
    { from: [-0.3, 1.6, -4.7], to: [0.3, 7, -4.3], color: IRON.dark },
    { from: [-3.6, 0, -4.2], to: [3.6, 1.8, -2.4], color: IRON.dark },
    { from: [-3.2, -1.6, -3.9], to: [3.2, 0.2, -2.2], color: IRON.light },
    { from: [-5, 8.6, -3.4], to: [-3, 11, 1.6], color: IRON.light },
    { from: [3, 8.6, -3.4], to: [5, 11, 1.6], color: IRON.light },
    { from: [1.2, 3, -4.75], to: [2.4, 4.2, -4.35], color: IRON.rust },
    { from: [-2.6, 4.6, -4.75], to: [-1.8, 5.4, -4.35], color: "#14140f" },
  ],
  /** Two bottles on its back that leak, and what has caught fire of it. */
  bottles: [
    { from: [-3, 1.6, 2], to: [-0.3, 10, 5], color: "#5a5f50" },
    { from: [0.3, 1.6, 2], to: [3, 10, 5], color: "#5a5f50" },
    { from: [-3.1, 7.6, 1.9], to: [3.1, 8.6, 5.1], color: IRON.black },
    { from: [-0.5, 10, 3], to: [0.5, 11.6, 4.4], color: BRASS },
    { from: [-2.6, 1.4, -2.35], to: [-1.9, 10.1, 2.2], color: IRON.black },
    { from: [1.9, 1.4, -2.35], to: [2.6, 10.1, 2.2], color: IRON.black },
  ],
  blaze: [
    { from: [-2.6, 2.6, 5], to: [-0.8, 7, 5.5], color: GLOWS },
    { from: [0.8, 3.4, 5], to: [2.6, 6.4, 5.5], color: GLOWS },
    { from: [-3.4, 6.4, -2.4], to: [-1.8, 11.4, -1.9], color: GLOWS },
    { from: [1, 1.4, -2.4], to: [2.8, 4.6, -1.9], color: GLOWS },
    { from: [-4.4, 10, -1], to: [-2.6, 12.4, 1], color: GLOWS },
    { from: [2.4, 10, -0.4], to: [4.2, 13, 1.4], color: GLOWS },
    { from: [-0.6, 10.2, 0.8], to: [0.8, 12, 2], color: GLOWS },
  ],
  satchelBag: [
    { from: [3.2, -3, -2.6], to: [6.8, 3, 2.6], color: LEATHER },
    { from: [3.1, 1, -2.8], to: [7, 3.4, 2.8], color: "#6e4f33" },
    { from: [6.8, -0.4, -0.6], to: [7.2, 1.2, 0.6], color: BRASS },
    { from: [-3.4, 8, -2.3], to: [-1.8, 10.2, 2.3], color: LEATHER },
    { from: [-2.4, 6, -2.4], to: [-0.6, 8.4, -1.9], color: LEATHER },
    { from: [-0.8, 4, -2.4], to: [1, 6.4, -1.9], color: LEATHER },
    { from: [0.8, 2, -2.4], to: [3.4, 4.4, -1.9], color: LEATHER },
    // What it was meant to deliver.
    { from: [3.8, 3, -1.6], to: [5, 6, -0.4], color: "#a03a2c" },
    { from: [5, 3, -0.2], to: [6.2, 5.4, 1], color: "#a03a2c" },
  ],
  fuse: [
    { from: [4.1, 6, -1.3], to: [4.7, 7.4, -0.7], color: GLOWS },
    { from: [5.3, 5.4, 0.1], to: [5.9, 6.6, 0.7], color: GLOWS },
  ],
  minersHat: [
    { from: [-2.4, 4.6, -2.4], to: [2.4, 6.8, 2.4], color: "#6d5a34" },
    { from: [-2.9, 4.4, -3.4], to: [2.9, 5, 2.9], color: "#54452a" },
    { from: [-0.9, 5, -3.2], to: [0.9, 6.6, -2.3], color: BRASS },
  ],
  minersLamp: [{ from: [-0.6, 5.2, -3.5], to: [0.6, 6.4, -3.1], color: GLOWS }],
  /** Grown out of a shovel, or the shovel into it. */
  claws: [
    { from: [-1.6, HAND - 1, -1.4], to: [1.6, HAND + 1.4, 1.4], color: "#4c5638" },
    { from: [-2.4, HAND - 4.4, -0.6], to: [2.4, HAND - 0.6, 0.6], color: IRON.dark },
    ...[-2.3, -0.9, 0.5, 1.7].map(
      (x): ModelBox => ({ from: [x, HAND - 7.4, -0.4], to: [x + 0.7, HAND - 4.4, 0.4], color: IRON.light }),
    ),
  ],
  timbers: [
    { from: [-5.4, 8.6, 1.8], to: [5.4, 10.4, 3.6], color: WOOD.dark },
    { from: [-1.2, -1, 1.9], to: [1.2, 8.8, 3.4], color: WOOD.light },
    { from: [-2.5, 0.8, -2.3], to: [2.5, 1.8, 2.3], color: LEATHER },
    { from: [2.4, 1, 2], to: [4.4, 5, 3.6], color: IRON.dark },
  ],
  /** Wound around whoever climbed the wrong pole. */
  coil: [
    { from: [-1.4, 0.6, 2], to: [1.4, 12.4, 4.8], color: "#5e6a5a" },
    ...[1.4, 3.6, 5.8, 8, 10.2].map(
      (y): ModelBox => ({ from: [-2.6, y, 1.9], to: [2.6, y + 1.2, 5.8], color: COPPER }),
    ),
    { from: [-3.4, 0, -2.4], to: [3.4, 1.4, 2.4], color: LEATHER },
    { from: [-3.6, 6, -2.5], to: [3.6, 6.6, 2.4], color: "#1d1f1c" },
    { from: [-3.6, 3.6, -2.5], to: [3.6, 4.2, 2.4], color: "#1d1f1c" },
    { from: [-4.6, 11, 2.6], to: [4.6, 12, 3.6], color: WOOD.dark },
    { from: [-4.6, 12, 2.6], to: [-3.6, 14, 3.6], color: "#d8e2e4" },
    { from: [3.6, 12, 2.6], to: [4.6, 14, 3.6], color: "#d8e2e4" },
  ],
  sparks: [
    { from: [-4.4, 14, 2.8], to: [-3.8, 16.4, 3.4], color: GLOWS },
    { from: [3.8, 14, 2.8], to: [4.4, 15.8, 3.4], color: GLOWS },
    { from: [-3.6, 15.4, 2.9], to: [3.6, 15.8, 3.3], color: GLOWS },
    { from: [-2.7, 4.9, 5.7], to: [2.7, 5.5, 6], color: GLOWS },
    { from: [-2.7, 9.3, 5.7], to: [2.7, 9.9, 6], color: GLOWS },
  ],
  /** It hangs from what may once have been shoulders. */
  shroud: [
    { from: [-4, -9, -2.6], to: [4, 10.6, 2.8], color: "#3a3a44" },
    { from: [-4.8, -11, -1.6], to: [-2, 4, 3.4], color: "#2c2c36" },
    { from: [1.6, -12, -2], to: [4.8, 5, 3.2], color: "#2c2c36" },
    { from: [-2, -12.4, 0], to: [1.4, -7, 3.8], color: "#23232b" },
  ],
  hood: [
    { from: [-2.6, 0.6, -1.6], to: [2.6, 6.6, 3], color: "#2c2c36" },
    { from: [-2.6, 5.2, -3], to: [2.6, 6.8, -1.4], color: "#3a3a44" },
    { from: [-2.7, 0.6, -2.8], to: [-2, 6, -1.4], color: "#3a3a44" },
    { from: [2, 0.6, -2.8], to: [2.7, 6, -1.4], color: "#3a3a44" },
  ],
  veil: [
    { from: [-2.5, 0, -1], to: [2.5, 6.4, 2.9], color: BLACK_SILK },
    { from: [-3, -7, 1.8], to: [3, 5, 3.6], color: BLACK_SILK },
    { from: [-2.5, 5, -2.7], to: [2.5, 6.6, 0], color: BLACK_SILK },
    { from: [-3.6, 6.4, -2.4], to: [3.6, 7, 2.4], color: "#26252e" },
    { from: [0.6, 7, -1.6], to: [2.6, 8.6, 0.4], color: "#7a2b3a" },
  ],
  mourning: [
    { from: [-3.4, 0, -2.4], to: [3.4, 10.3, 2.4], color: BLACK_SILK },
    { from: [-3.9, -3.6, -3], to: [3.9, 0.6, 3], color: BLACK_SILK },
    { from: [-4.8, -8, -3.8], to: [4.8, -3.4, 3.9], color: "#1e1d25" },
    { from: [-5.6, -12, -4.6], to: [5.6, -7.8, 4.8], color: BLACK_SILK },
    { from: [-1.4, 8.4, -2.8], to: [1.4, 10.6, -2.2], color: "#cfc6b0" },
    { from: [-0.4, 6.6, -2.7], to: [0.4, 7.6, -2.3], color: BRASS },
  ],
} as const satisfies Readonly<Record<string, readonly ModelBox[]>>;
