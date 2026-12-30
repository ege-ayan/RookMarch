import type { ModelBox } from "../solid/box-model.ts";

/** What the large ones carry, wear or have become. Measured as in zombie-props.ts, and drawn larger with their owner. */

const IRON = { light: "#6f726b", dark: "#45463f", rust: "#7c4a2c", black: "#26261f" } as const;
const WOOD = { light: "#8a6238", dark: "#573d24" } as const;
const BRASS = "#a8883e";
const LEATHER = "#4d3826";
const LINEN = "#d5ceb6";
const HIDE = { light: "#7f7c5c", dark: "#5a583f" } as const;
const FLESH = "#5c1f1c";
const BONE = "#cfc6a4";
const GLOWS = "#ffffff";
/** The end of the arm of a large one. */
const FIST = -12;

const STRAPS: readonly ModelBox[] = [
  { from: [-2.8, 0.6, -2.35], to: [-2, 10.3, 2.3], color: LEATHER },
  { from: [2, 0.6, -2.35], to: [2.8, 10.3, 2.3], color: LEATHER },
];

export const BOSS_PROPS = {
  greatArm: [
    { from: [-2.4, -4, -2.4], to: [2.4, 2.6, 2.4], color: HIDE.light },
    { from: [-2.1, -9, -2.1], to: [2.1, -4, 2.1], color: HIDE.dark },
    { from: [-2.6, -12.4, -2.6], to: [2.6, -9, 2.6], color: HIDE.light },
    { from: [-2.6, -7, -2.3], to: [-1.8, -5, -0.8], color: "#5c1f1c" },
    { from: [-2.5, -13.6, -2.4], to: [-1.2, -12.4, 1], color: HIDE.dark },
    { from: [-0.6, -13.8, -2.4], to: [0.6, -12.4, 1], color: HIDE.dark },
    { from: [1.2, -13.6, -2.4], to: [2.5, -12.4, 1], color: HIDE.dark },
    // A chain that it has torn from a wall.
    { from: [-2.7, -8.8, -2.7], to: [2.7, -7.8, 2.7], color: IRON.black },
    { from: [2.4, -14.4, 1.6], to: [3.2, -8, 2.4], color: IRON.black },
  ],

  // The Butcher.
  paunch: [
    { from: [-4.4, -1, -4.2], to: [4.4, 6.6, 2.4], color: HIDE.light },
    { from: [-3.6, -4.6, -4.7], to: [3.6, 8.4, -4], color: LINEN },
    { from: [-2.6, -3.2, -4.9], to: [0.6, 1.4, -4.6], color: "#6d2a22" },
    { from: [1, 2.6, -4.9], to: [3, 6.4, -4.6], color: "#6d2a22" },
    { from: [-4.6, 0.2, -4.4], to: [4.6, 1, 2.6], color: LEATHER },
    { from: [3.6, -5, -2], to: [4.8, 0.4, -1.6], color: "#b4bbbe" },
    { from: [-5, -4, -1], to: [-4.2, 0.4, 1], color: "#b4bbbe" },
    { from: [-4.6, 7.6, -3], to: [4.6, 11.6, 2.8], color: HIDE.dark },
  ],
  paunchGlow: [
    { from: [-2.4, 1.4, -5.1], to: [2.2, 4.8, -4.7], color: GLOWS },
    { from: [-3.4, 4.8, -5], to: [-2.6, 6.6, -4.7], color: GLOWS },
  ],
  cooksHat: [
    { from: [-2.4, 4.8, -2.4], to: [2.4, 6.4, 2.4], color: LINEN },
    { from: [-3, 6.4, -3], to: [3, 9.8, 3], color: "#e6e0cc" },
    { from: [-2.4, 9.8, -2], to: [1.6, 11, 2.4], color: LINEN },
  ],
  cleaver: [
    { from: [-0.7, FIST - 4, -1], to: [0.7, FIST + 1, 0.8], color: WOOD.dark },
    { from: [-0.4, FIST - 13, -5.4], to: [0.4, FIST - 4, 1], color: "#a9b2b5" },
    { from: [-0.45, FIST - 13, -6.2], to: [0.45, FIST - 4.4, -5.2], color: "#dfe6e8" },
    { from: [-0.5, FIST - 12, -0.6], to: [0.5, FIST - 10.6, 0.6], color: IRON.black },
    { from: [-0.5, FIST - 9, -5.6], to: [0.5, FIST - 5.6, -3], color: FLESH },
  ],

  // The Stoker.
  furnace: [
    { from: [-4.4, -0.6, 2], to: [4.4, 11, 7], color: IRON.dark },
    { from: [-4.7, 3.4, 1.9], to: [4.7, 4.4, 7.2], color: IRON.black },
    { from: [-4.7, 8.6, 1.9], to: [4.7, 9.6, 7.2], color: IRON.black },
    { from: [-1.4, 11, 3], to: [1.4, 19, 5.8], color: IRON.black },
    { from: [-1.8, 18.4, 2.6], to: [1.8, 19.4, 6.2], color: IRON.rust },
    ...STRAPS,
  ],
  furnaceGlow: [
    ...[4.8, 6.2, 7.4].map((y): ModelBox => ({ from: [-3, y, 7.05], to: [3, y + 0.7, 7.4], color: GLOWS })),
    { from: [-3, 0.6, 7.05], to: [3, 2.6, 7.4], color: GLOWS },
    { from: [-1.1, 19.2, 3.3], to: [1.1, 19.6, 5.5], color: GLOWS },
  ],
  weldersMask: [
    { from: [-2.4, 0.4, -3.4], to: [2.4, 6, -2.2], color: IRON.dark },
    { from: [-2.6, 5, -3], to: [2.6, 6.4, 2.4], color: LEATHER },
    { from: [-2.2, 0.4, -2.6], to: [2.2, 1.4, 0], color: IRON.dark },
  ],
  maskGlow: [
    { from: [-1.6, 3, -3.6], to: [1.6, 4, -3.3], color: GLOWS },
    { from: [-1, 0.9, -3.6], to: [1, 1.9, -3.3], color: GLOWS },
  ],
  coalShovel: [
    { from: [-0.5, FIST - 7, -0.6], to: [0.5, FIST + 7, 0.4], color: WOOD.dark },
    { from: [-2.8, FIST - 14, -0.5], to: [2.8, FIST - 7, 0.5], color: IRON.black },
    { from: [-2, FIST - 13, -1.6], to: [2, FIST - 8, -0.4], color: "#ff7a26" },
  ],

  // The Concierge.
  frockCoat: [
    { from: [-3.5, -7, -2.5], to: [3.5, 10.4, 2.5], color: "#1f1d2a" },
    { from: [-4.2, -9, -2.8], to: [-0.5, -1, 2.9], color: "#191723" },
    { from: [0.5, -9, -2.8], to: [4.2, -1, 2.9], color: "#191723" },
    { from: [-1.3, 1, -2.8], to: [1.3, 10, -2.4], color: "#8a7a3a" },
    { from: [-0.8, 8.2, -3.1], to: [0.8, 10.2, -2.7], color: "#e6e0cc" },
    ...[2, 4, 6].map((y): ModelBox => ({ from: [-0.3, y, -3], to: [0.3, y + 0.6, -2.7], color: BRASS })),
    { from: [-4.8, 8.4, -2.4], to: [-2.8, 10.9, 2.4], color: BRASS },
    { from: [2.8, 8.4, -2.4], to: [4.8, 10.9, 2.4], color: BRASS },
    // The crossed keys of his trade.
    { from: [-2.9, 7, -2.9], to: [-2.5, 9, -2.5], color: BRASS },
    { from: [2.5, 7, -2.9], to: [2.9, 9, -2.5], color: BRASS },
    { from: [-3.2, 8.4, -2.9], to: [-2.2, 9.2, -2.5], color: BRASS },
    { from: [2.2, 8.4, -2.9], to: [3.2, 9.2, -2.5], color: BRASS },
  ],
  /** Every room of the hotel hangs on his back. */
  keyBoard: [
    { from: [-6, -2, 2.6], to: [6, 13, 4], color: WOOD.dark },
    { from: [-6.6, 12.4, 2.4], to: [6.6, 13.8, 4.6], color: WOOD.light },
    { from: [-6.6, -2.8, 2.4], to: [6.6, -1.6, 4.6], color: WOOD.light },
    ...[-0.6, 3, 6.6, 10.2].flatMap((y, row): ModelBox[] =>
      [-5, -2.9, -0.8, 1.3, 3.4].map((x, column) => {
        const drop = ((row * 5 + column * 3) % 4) * 0.35;
        return { from: [x, y - drop, 4], to: [x + 0.6, y + 1.8, 4.7], color: BRASS };
      }),
    ),
    ...STRAPS,
  ],
  keyGlow: [
    ...[-0.9, 2.6, 6.2, 9.8].flatMap((y, row): ModelBox[] =>
      [-5.2, -3.1, -1, 1.1, 3.2]
        .filter((_, column) => (row + column) % 3 !== 0)
        .map((x) => ({ from: [x, y, 4.6], to: [x + 1.1, y + 1, 5.1], color: GLOWS })),
    ),
  ],
  waxedHead: [
    { from: [-2.2, 4.4, -2.2], to: [-0.2, 5.9, 2.2], color: "#15130f" },
    { from: [0.2, 4.4, -2.2], to: [2.2, 5.9, 2.2], color: "#15130f" },
    { from: [-2.2, 3, 0], to: [2.2, 5.6, 2.3], color: "#15130f" },
    { from: [-2.6, 2, -2.7], to: [-0.1, 2.7, -2], color: "#15130f" },
    { from: [0.1, 2, -2.7], to: [2.6, 2.7, -2], color: "#15130f" },
    { from: [-3.1, 2.3, -2.6], to: [-2.5, 3.6, -2.1], color: "#15130f" },
    { from: [2.5, 2.3, -2.6], to: [3.1, 3.6, -2.1], color: "#15130f" },
  ],
  /** Longer than it ought to be, with a white glove. */
  glovedArm: [
    { from: [-1.5, -4, -1.5], to: [1.5, 1.6, 1.5], color: "#1f1d2a" },
    { from: [-1.2, -9.6, -1.2], to: [1.2, -4, 1.2], color: "#191723" },
    { from: [-1.5, -10.4, -1.5], to: [1.5, -9.4, 1.5], color: BRASS },
    { from: [-1.3, FIST - 1, -1.3], to: [1.3, -10.2, 1.3], color: "#e6e0cc" },
    ...[-1.2, -0.3, 0.6].map(
      (x): ModelBox => ({ from: [x, FIST - 4, -0.9], to: [x + 0.6, FIST - 1, -0.2], color: "#e6e0cc" }),
    ),
  ],
  deskBell: [
    { from: [-3, FIST - 2.6, -4], to: [3, FIST - 1.4, 2], color: WOOD.dark },
    { from: [-2.4, FIST - 5, -3.4], to: [2.4, FIST - 2.6, 1.4], color: "#d8b25a" },
    { from: [-1.6, FIST - 6.4, -2.6], to: [1.6, FIST - 5, 0.6], color: "#d8b25a" },
    { from: [-0.4, FIST - 7.6, -1.4], to: [0.4, FIST - 6.4, -0.6], color: IRON.dark },
  ],
  guestBook: [
    { from: [-0.9, FIST - 11, -5], to: [0.9, FIST - 1, 3], color: "#6d2a22" },
    { from: [-0.6, FIST - 10.8, -5.3], to: [0.6, FIST - 1.4, 2.6], color: "#e6e0cc" },
    { from: [-1, FIST - 9.6, -3.4], to: [1, FIST - 8.8, 1.4], color: BRASS },
    { from: [-1, FIST - 3.6, -3.4], to: [1, FIST - 2.8, 1.4], color: BRASS },
  ],

  // The Soprano.
  operaGown: [
    { from: [-3.8, 0, -2.8], to: [3.8, 9.8, 2.8], color: "#5e1420" },
    { from: [-5.2, -4, -4.4], to: [5.2, 1, 4.4], color: "#701a28" },
    { from: [-6.6, -8, -5.8], to: [6.6, -3.6, 6], color: "#5e1420" },
    { from: [-7.8, -12.4, -7], to: [7.8, -7.6, 7.6], color: "#701a28" },
    { from: [-5, -13, 6], to: [5, -10, 13], color: "#5e1420" },
    ...[-6, -2, 2, 6].map(
      (x): ModelBox => ({ from: [x - 0.4, -12.6, -7.3], to: [x + 0.4, -7, -6.8], color: "#c9a24a" }),
    ),
    // What the wardrobe took for armour.
    { from: [-3.6, 3.6, -3.8], to: [3.6, 9.4, -2.6], color: "#c79a3e" },
    { from: [-0.4, 3, -4.2], to: [0.4, 9.6, -3.6], color: "#8a6a24" },
    { from: [-3.8, 2.6, -3.6], to: [3.8, 3.8, 3], color: "#8a6a24" },
    { from: [-5.4, 8, -2.6], to: [-3, 11, 2.6], color: "#c79a3e" },
    { from: [3, 8, -2.6], to: [5.4, 11, 2.6], color: "#c79a3e" },
  ],
  throatGlow: [
    { from: [-1.1, -1, -1.9], to: [1.1, 1, -0.9], color: GLOWS },
    { from: [-0.5, -2, -2.4], to: [0.5, -0.8, -1.2], color: GLOWS },
  ],
  hornedHelmet: [
    { from: [-2.5, 4.6, -2.5], to: [2.5, 7.4, 2.5], color: "#c79a3e" },
    { from: [-2.8, 4.4, -2.8], to: [2.8, 5.2, 2.8], color: "#8a6a24" },
    { from: [-0.4, 5, -2.9], to: [0.4, 8.2, 2.7], color: "#8a6a24" },
    { from: [-4.6, 5.4, -0.8], to: [-2.4, 7, 0.8], color: BONE },
    { from: [-5.6, 6, -0.7], to: [-4.2, 9.4, 0.7], color: BONE },
    { from: [-5.2, 9, -0.5], to: [-4.2, 11.4, 0.5], color: "#e6dfc4" },
    { from: [2.4, 5.4, -0.8], to: [4.6, 7, 0.8], color: BONE },
    { from: [4.2, 6, -0.7], to: [5.6, 9.4, 0.7], color: BONE },
    { from: [4.2, 9, -0.5], to: [5.2, 11.4, 0.5], color: "#e6dfc4" },
  ],
  braids: [
    ...[-3.2, 2].flatMap((x): ModelBox[] =>
      [2.6, 0.4, -1.8, -4, -6.2].map((y, index) => ({
        from: [x + (index % 2) * 0.2, y, -2.4 - index * 0.15],
        to: [x + 1.2 - (index % 2) * 0.2, y + 2, -1 - index * 0.15],
        color: "#b8984e",
      })),
    ),
    { from: [-3.1, -7.2, -3], to: [-1.9, -6.2, -1.6], color: "#7a2230" },
    { from: [1.9, -7.2, -3], to: [3.1, -6.2, -1.6], color: "#7a2230" },
  ],
  /** She has no need of what is behind it. */
  blindfold: [
    { from: [-2.2, 2.7, -2.5], to: [2.2, 4.3, 2.3], color: "#26232b" },
    { from: [-1.6, 1, -2.35], to: [-0.8, 2.9, -2], color: FLESH },
    { from: [0.8, 0.4, -2.35], to: [1.5, 2.9, -2], color: FLESH },
  ],
  operaArm: [
    { from: [-1.8, -3.6, -1.8], to: [1.8, 1.8, 1.8], color: "#8e9a72" },
    { from: [-1.7, -10, -1.7], to: [1.7, -3.4, 1.7], color: "#d5ceb6" },
    { from: [-1.9, -4.2, -1.9], to: [1.9, -3.2, 1.9], color: BRASS },
    { from: [-1.8, FIST - 0.6, -1.6], to: [1.8, -9.8, 1.6], color: "#d5ceb6" },
    ...[-1.6, -0.4, 0.8].map(
      (x): ModelBox => ({ from: [x, FIST - 3.4, -1.1], to: [x + 0.7, FIST - 0.6, -0.3], color: "#d5ceb6" }),
    ),
  ],
  stageSpear: [
    { from: [-0.5, FIST - 16, -0.6], to: [0.5, FIST + 14, 0.4], color: WOOD.light },
    { from: [-1.6, FIST - 19, -0.5], to: [1.6, FIST - 16, 0.3], color: IRON.light },
    { from: [-0.9, FIST - 23, -0.5], to: [0.9, FIST - 19, 0.3], color: IRON.light },
    { from: [-1.2, FIST - 15.8, -1], to: [1.2, FIST - 14.6, 0.8], color: "#7a2230" },
  ],

  // The Foreman.
  leatherApron: [
    { from: [-4, 0, -2.8], to: [4, 10.6, 2.8], color: "#3f4a52" },
    { from: [-3.6, -8, -3.2], to: [3.6, 8.4, -2.6], color: LEATHER },
    { from: [-4.3, 0.6, -3], to: [4.3, 1.8, 3], color: IRON.black },
    { from: [-3, -5, -3.6], to: [-0.4, -1.6, -3.1], color: "#5f4630" },
    { from: [0.8, -4, -3.8], to: [1.4, -0.6, -3.2], color: "#e6e0cc" },
    { from: [2, -4.4, -3.8], to: [2.6, -1, -3.2], color: "#9c3227" },
    { from: [-5.4, 7.6, -2.8], to: [-3.4, 11.2, 2.8], color: "#3f4a52" },
    { from: [3.4, 7.6, -2.8], to: [5.4, 11.2, 2.8], color: "#3f4a52" },
  ],
  /** Everybody has a card, and nobody has ever handed one in. */
  cardRack: [
    { from: [-5.4, -2, 2.6], to: [5.4, 14, 4.6], color: "#3c4a42" },
    ...[-0.6, 3, 6.6, 10.2].flatMap((y): ModelBox[] => [
      ...[-4.8, -2.7, -0.6, 1.5, 3.4].map(
        (x, index): ModelBox => ({
          from: [x, y, 4.4],
          to: [x + 1.6, y + 2.4 + (index % 3) * 0.4, 5],
          color: index % 4 === 2 ? "#c98a6a" : "#ddd3b4",
        }),
      ),
      { from: [-5.2, y - 0.5, 4.4], to: [5.2, y + 0.9, 5.3], color: "#2c3831" },
    ]),
    ...STRAPS,
  ],
  /** What the clock covers. */
  mainspring: [
    { from: [-1.6, 4.6, -3.7], to: [1.6, 8.4, -3.1], color: GLOWS },
    { from: [-2.4, 5.8, -3.6], to: [2.4, 7.2, -3.1], color: GLOWS },
  ],
  timeClock: [
    { from: [-3.8, 0.6, -6.2], to: [3.8, 10.4, -3.2], color: WOOD.dark },
    { from: [-4.2, 10, -6.6], to: [4.2, 11.2, -3], color: WOOD.light },
    { from: [-4.2, 0, -6.6], to: [4.2, 1, -3], color: WOOD.light },
    { from: [-2.9, 4.2, -6.6], to: [2.9, 9.6, -6.1], color: "#ece4c8" },
    { from: [-2.4, 3.8, -6.55], to: [2.4, 10, -6.1], color: "#ece4c8" },
    { from: [-0.3, 6.7, -6.9], to: [0.3, 9, -6.5], color: IRON.black },
    { from: [-0.3, 6.6, -6.9], to: [1.9, 7.2, -6.5], color: IRON.black },
    { from: [-2, 1.8, -6.6], to: [2, 2.6, -6.1], color: IRON.black },
    { from: [-2.6, 1.4, -6.8], to: [2.6, 1.9, -6.1], color: BRASS },
    { from: [-2.6, 11.2, -5.8], to: [-0.6, 12.8, -3.8], color: BRASS },
    { from: [0.6, 11.2, -5.8], to: [2.6, 12.8, -3.8], color: BRASS },
  ],
  flatCap: [
    { from: [-2.6, 4.8, -2.4], to: [2.6, 6.6, 2.6], color: "#4c4a40" },
    { from: [-2.4, 4.6, -4], to: [2.4, 5.3, -2], color: "#38362e" },
    { from: [-2.1, 1.4, -2.6], to: [2.1, 2.5, -2], color: "#4a3a2a" },
    // His whistle.
    { from: [-0.5, 0.6, -3.6], to: [0.5, 1.4, -2.2], color: BRASS },
  ],
  bigWrench: [
    { from: [-1, FIST - 13, -1], to: [1, FIST + 4, 1], color: IRON.light },
    { from: [-3.4, FIST - 17, -1.1], to: [3.4, FIST - 13, 1.1], color: IRON.dark },
    { from: [-3.4, FIST - 21, -1.1], to: [-1.2, FIST - 17, 1.1], color: IRON.dark },
    { from: [1.2, FIST - 20, -1.1], to: [3.4, FIST - 17, 1.1], color: IRON.dark },
  ],

  // The Field Marshal.
  fieldCoat: [
    { from: [-4, -12, -3], to: [4, 10.6, 3], color: "#59615a" },
    { from: [-5, -13, -3.5], to: [-0.4, -2, 3.7], color: "#4d554f" },
    { from: [0.4, -13, -3.5], to: [5, -2, 3.7], color: "#4d554f" },
    { from: [-3, 4.4, -3.5], to: [-0.8, 10.4, -2.9], color: "#a02a24" },
    { from: [0.8, 4.4, -3.5], to: [3, 10.4, -2.9], color: "#a02a24" },
    { from: [-4.2, 0.4, -3.3], to: [4.2, 1.8, 3.3], color: "#2f2418" },
    { from: [-0.7, 0.2, -3.7], to: [0.7, 2, -3.2], color: BRASS },
    { from: [-6, 9.4, -2.4], to: [-3.2, 11.4, 2.4], color: "#c9a23a" },
    { from: [3.2, 9.4, -2.4], to: [6, 11.4, 2.4], color: "#c9a23a" },
    ...[3, 5, 7].flatMap((y): ModelBox[] =>
      [-0.6, 0.2].map((x) => ({ from: [x, y - 0.4, -3.6], to: [x + 0.4, y, -3.2], color: BRASS })),
    ),
    // Medals from every campaign, most of them his own idea.
    ...["#c9a23a", "#b9c2c6", "#a8673c", "#c9a23a"].map(
      (color, index): ModelBox => ({ from: [-4 + index * 0.9, 2.4, -3.7], to: [-3.4 + index * 0.9, 3.5, -3.3], color }),
    ),
    ...["#9c3227", "#3e5f7a", "#c9b83f", "#43584a"].map(
      (color, index): ModelBox => ({ from: [-4 + index * 0.9, 3.5, -3.7], to: [-3.4 + index * 0.9, 4.5, -3.3], color }),
    ),
  ],
  /** The wake-up line. He never hung up. */
  switchboard: [
    { from: [-5, -1, 3], to: [5, 13, 7], color: WOOD.dark },
    { from: [-5.6, 12.6, 2.8], to: [5.6, 14, 7.6], color: WOOD.light },
    { from: [-4.2, 1, 7], to: [4.2, 11.6, 7.4], color: IRON.black },
    { from: [-6.4, 8, 4], to: [-5, 9.6, 6], color: BRASS },
    { from: [5, 8, 4], to: [6.4, 9.6, 6], color: BRASS },
    // Cords that hang down to where the others lie.
    ...[-3.6, -1.4, 0.8, 3].map(
      (x, index): ModelBox => ({ from: [x, -9 - index * 1.4, 7.2], to: [x + 0.4, 2, 7.9], color: "#7a2b22" }),
    ),
    ...STRAPS,
  ],
  switchGlow: [
    ...[3, 5.4, 7.8, 10].flatMap((y, row): ModelBox[] =>
      [-3.6, -1.9, -0.2, 1.5, 3].map((x, column) => ({
        from: [x, y, 7.3],
        to: [x + ((row + column) % 2 === 0 ? 0.9 : 0.5), y + 0.8, 7.8],
        color: GLOWS,
      })),
    ),
  ],
  peakedCap: [
    { from: [-2.3, 4.6, -2.3], to: [2.3, 5.8, 2.3], color: "#a02a24" },
    { from: [-3.2, 5.8, -3], to: [3.2, 7.6, 2.8], color: "#59615a" },
    { from: [-2.9, 7.4, -3.4], to: [2.9, 8.6, 0.4], color: "#59615a" },
    { from: [-2.3, 4.3, -3.8], to: [2.3, 4.9, -2.2], color: "#14130f" },
    { from: [-2.2, 4.9, -2.7], to: [2.2, 5.4, -2.2], color: "#c9a23a" },
    { from: [-0.7, 6.2, -3.4], to: [0.7, 7.6, -2.9], color: "#c9a23a" },
    { from: [-2.4, 1.7, -2.7], to: [2.4, 2.5, -2], color: "#d5ceb6" },
    { from: [-3, 1.2, -2.5], to: [-2.2, 2.2, -1.6], color: "#d5ceb6" },
    { from: [2.2, 1.2, -2.5], to: [3, 2.2, -1.6], color: "#d5ceb6" },
  ],
  monocle: [{ from: [0.4, 2.9, -2.5], to: [1.7, 4.1, -2.25], color: GLOWS }],
  coatArm: [
    { from: [-2.2, -4, -2.2], to: [2.2, 2.4, 2.2], color: "#59615a" },
    { from: [-2, -9, -2], to: [2, -4, 2], color: "#4d554f" },
    { from: [-2.4, -10, -2.4], to: [2.4, -8.2, 2.4], color: "#a02a24" },
    { from: [-2.1, FIST - 1.6, -2.1], to: [2.1, -9.8, 2.1], color: "#2f2418" },
  ],
  /** One card for each suit, and one that nobody else has seen. */
  handOfCards: [
    ...[-4.4, -2.6, -0.8, 1, 2.8].flatMap((x, index): ModelBox[] => {
      const rise = 2 - Math.abs(index - 2) * 0.8;
      const [low, back] = [FIST - 9 - rise, index * 0.3 - 3];
      return [
        { from: [x, low, back], to: [x + 2.6, FIST - 1.6, back + 0.25], color: "#ece4c8" },
        {
          from: [x + 0.9, low + 2.6, back - 0.1],
          to: [x + 1.7, low + 3.8, back + 0.35],
          color: index % 2 === 0 ? "#a02a24" : "#14130f",
        },
      ];
    }),
  ],
  marshalSabre: [
    { from: [-0.5, FIST - 2, -0.7], to: [0.5, FIST + 2.6, 0.5], color: "#2f2418" },
    { from: [-0.6, FIST - 3, -2.6], to: [0.6, FIST - 2, 1.4], color: "#c9a23a" },
    { from: [-0.25, FIST - 16, -0.9], to: [0.25, FIST - 3, 0.5], color: "#c3cbce" },
    { from: [-0.25, FIST - 22, -1.7], to: [0.25, FIST - 16, -0.4], color: "#dfe6e8" },
  ],
  /** Dealt to himself, and as hard as they look. */
  diamondPlates: [
    ...[-6.4, -2.2, 2].flatMap((x, index): ModelBox[] => {
      const [low, front] = [index === 1 ? -1 : 0.6, index === 1 ? -6.2 : -5.4];
      return [
        { from: [x, low, front], to: [x + 4.4, low + 10, front + 1], color: "#dfeaf0" },
        { from: [x + 1.5, low + 3, front - 0.3], to: [x + 2.9, low + 7, front + 0.2], color: "#c0322a" },
        { from: [x + 0.9, low + 4.2, front - 0.3], to: [x + 3.5, low + 5.8, front + 0.2], color: "#c0322a" },
      ];
    }),
  ],
} as const satisfies Readonly<Record<string, readonly ModelBox[]>>;
