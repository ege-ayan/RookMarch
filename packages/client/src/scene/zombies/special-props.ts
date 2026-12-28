import type { ModelBox } from "../solid/box-model.ts";

/** What the common and the special dead carry, wear or have become. Measured as in zombie-props.ts. */

const IRON = { light: "#7a7d74", dark: "#45463f", rust: "#7c4a2c", black: "#26261f" } as const;
const WOOD = { light: "#8a6238", dark: "#573d24" } as const;
const LEATHER = "#5c4129";
const CANVAS = "#6f6a4c";
const LINEN = "#c9c2a8";
const BRASS = "#a8883e";
const COPPER = "#a8673c";
const ICE = { light: "#d5edf4", dark: "#8fbccb" } as const;
const BLACK_SILK = "#17161c";
const GLOWS = "#ffffff";
/** The tip of whatever is held in a hand points away from the arm, which hangs down. */
const HAND = -8;

export const SPECIAL_PROPS = {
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
  pack: [
    { from: [-2.8, 2, 2], to: [2.8, 9, 4.8], color: CANVAS },
    { from: [-3.4, 9, 2.2], to: [3.4, 10.8, 4.6], color: "#565844" },
    { from: [-1.6, 3, 4.8], to: [1.6, 6, 5.4], color: "#565844" },
    { from: [-3.2, 0.4, -2.3], to: [3.2, 1.4, 2.4], color: LEATHER },
    { from: [2.8, 1, 2.2], to: [4.4, 4.6, 4], color: IRON.dark },
    { from: [-2.6, 1.4, -2.35], to: [-1.9, 10.1, 2.2], color: LEATHER },
    { from: [1.9, 1.4, -2.35], to: [2.6, 10.1, 2.2], color: LEATHER },
  ],
  rifle: [
    { from: [-0.6, HAND - 1, -1.4], to: [0.6, HAND + 5, 0.6], color: WOOD.dark },
    { from: [-0.6, HAND - 9, -1], to: [0.6, HAND - 1, 0.2], color: WOOD.light },
    { from: [-0.4, HAND - 15, -0.8], to: [0.4, HAND - 1, -0.1], color: IRON.dark },
    { from: [-0.15, HAND - 20, -0.6], to: [0.15, HAND - 15, 0], color: IRON.rust },
    { from: [0.6, HAND - 1.4, -0.9], to: [1.5, HAND - 0.7, -0.3], color: IRON.black },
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
  headMirror: [
    { from: [-2.2, 4.4, -2.3], to: [2.2, 5.1, 2.3], color: LEATHER },
    { from: [0.2, 4.2, -2.9], to: [2.2, 6.4, -2.4], color: "#d8e2e4" },
    { from: [0.9, 4.9, -3.05], to: [1.5, 5.6, -2.85], color: IRON.black },
    { from: [-2.1, 1.2, -2.5], to: [2.1, 2.5, -2.05], color: LINEN },
  ],
  threads: [
    { from: [-3.2, -5, -2.7], to: [3.2, 8.6, -2.05], color: "#d5ceb6" },
    { from: [-2.2, 0, -2.95], to: [0.6, 5, -2.65], color: "#7a2b22" },
    { from: [0.8, -4, -2.95], to: [2.6, -1.4, -2.65], color: "#7a2b22" },
    // Needles in a row, and a reel on each side.
    ...[-1.8, -0.9, 0, 0.9, 1.8].map(
      (x): ModelBox => ({ from: [x - 0.12, 6.4, -3.1], to: [x + 0.12, 8.2, -2.7], color: IRON.light }),
    ),
    { from: [-5, 0, -1.2], to: [-3.1, 2.4, 1.2], color: "#a04a3a" },
    { from: [3.1, 0, -1.2], to: [5, 2.4, 1.2], color: "#3e5f7a" },
  ],
  boneSaw: [
    { from: [-0.6, HAND - 2, -1], to: [0.6, HAND + 1.6, 0.8], color: WOOD.dark },
    { from: [-0.2, HAND - 10, -1.6], to: [0.2, HAND - 2, 0.9], color: "#b4bbbe" },
    ...[-9.4, -7.6, -5.8, -4].map(
      (y): ModelBox => ({ from: [-0.2, HAND + y, -2.2], to: [0.2, HAND + y + 0.9, -1.6], color: "#b4bbbe" }),
    ),
  ],
  drum: [
    { from: [-4.6, -2.4, -9.6], to: [4.6, 4.4, -2.4], color: "#8c2f27" },
    { from: [-4.8, 3.8, -9.8], to: [4.8, 5, -2.2], color: BRASS },
    { from: [-4.8, -3, -9.8], to: [4.8, -1.8, -2.2], color: BRASS },
    { from: [-4.2, 5, -9.2], to: [4.2, 5.2, -2.8], color: "#ddd3b4" },
    ...[-3.6, -1.2, 1.2, 3.6].map(
      (x): ModelBox => ({ from: [x - 0.2, -1.8, -9.8], to: [x + 0.2, 3.8, -9.5], color: "#ddd3b4" }),
    ),
    { from: [-3.2, 4, -2.6], to: [-2.2, 10.2, 2.2], color: "#ddd3b4" },
    { from: [2.2, 4, -2.6], to: [3.2, 10.2, 2.2], color: "#ddd3b4" },
  ],
  drumstick: [
    { from: [-0.3, HAND - 6.6, -0.5], to: [0.3, HAND, 0.1], color: WOOD.light },
    { from: [-0.65, HAND - 8, -0.85], to: [0.65, HAND - 6.6, 0.45], color: "#ddd3b4" },
  ],
  shako: [
    { from: [-2.4, 4.8, -2.4], to: [2.4, 10.4, 2.4], color: "#25283a" },
    { from: [-2.6, 10, -2.6], to: [2.6, 10.8, 2.6], color: BRASS },
    { from: [-2.6, 4.6, -3.6], to: [2.6, 5.2, -2.2], color: IRON.black },
    { from: [-0.8, 7, -2.7], to: [0.8, 9, -2.3], color: BRASS },
    { from: [-0.6, 10.8, -2.4], to: [0.6, 14, -1.2], color: "#b4342a" },
  ],
  gullet: [
    { from: [-3.8, 0, -4.4], to: [3.8, 6.4, 2.2], color: "#7d8a4c" },
    { from: [-3, 6.2, -4.8], to: [3, 11, 1], color: "#8b9a56" },
    { from: [-4.2, 1.4, -3], to: [-3.6, 5, 1], color: "#5c6a38" },
    { from: [2, -1, -4.6], to: [3.4, 1.6, -4], color: "#5c6a38" },
  ],
  gulletGlow: [
    { from: [-2, 7, -5.2], to: [2, 10, -4.7], color: GLOWS },
    { from: [-2.6, 2.6, -4.7], to: [-1, 5, -4.3], color: GLOWS },
    { from: [1.2, 1.4, -4.7], to: [2.6, 3.4, -4.3], color: GLOWS },
  ],
  icicles: [
    { from: [-5.6, 8, -2.6], to: [-2.4, 12, 2.6], color: ICE.light },
    { from: [2.4, 8, -2.6], to: [5.6, 11.4, 2.6], color: ICE.light },
    { from: [-6.4, 10.4, -1], to: [-4.4, 15, 1], color: ICE.dark },
    { from: [3.6, 10.4, -1.2], to: [5.4, 14, 0.6], color: ICE.dark },
    { from: [-2, 10, 1.2], to: [0, 14.6, 2.8], color: ICE.light },
    { from: [-3.4, 0, -3.2], to: [3.4, 4, 2.8], color: ICE.dark },
    ...[-3, -1, 1, 2.6].map(
      (x, index): ModelBox => ({
        from: [x - 0.5, -3.4 - (index % 2) * 1.6, -3],
        to: [x + 0.5, 0.2, -2],
        color: ICE.light,
      }),
    ),
  ],
  iceClub: [
    { from: [-1.8, HAND - 5, -1.8], to: [1.8, HAND + 1.6, 1.8], color: ICE.light },
    { from: [-2.6, HAND - 9, -2.4], to: [2.4, HAND - 4.4, 2.4], color: ICE.dark },
    { from: [-1, HAND - 11.6, -1], to: [1.2, HAND - 9, 1], color: ICE.light },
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
