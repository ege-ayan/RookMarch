import type { ModelBox } from "../solid/box-model.ts";

/** What the large ones carry, wear or have become. Measured as in zombie-props.ts, and drawn larger with their owner. */

const IRON = { light: "#6f726b", dark: "#45463f", rust: "#7c4a2c", black: "#26261f" } as const;
const WOOD = { light: "#8a6238", dark: "#573d24", pale: "#a98252" } as const;
const BRASS = "#a8883e";
const COPPER = "#a8673c";
const LEATHER = "#4d3826";
const LINEN = "#d5ceb6";
const HIDE = { light: "#7f7c5c", dark: "#5a583f" } as const;
const FLESH = "#5c1f1c";
const BONE = "#cfc6a4";
const WATER = { light: "#5f8a86", dark: "#3f6663", weed: "#3c5a2e" } as const;
const ICE = { light: "#d5edf4", dark: "#8fbccb", deep: "#5e90a6" } as const;
const FUR = "#8b8172";
const GLOWS = "#ffffff";
/** The end of the arm of a large one. */
const FIST = -12;

const STRAPS: readonly ModelBox[] = [
  { from: [-2.8, 0.6, -2.35], to: [-2, 10.3, 2.3], color: LEATHER },
  { from: [2, 0.6, -2.35], to: [2.8, 10.3, 2.3], color: LEATHER },
];

/** Bolted together from whatever was lying about, over the whole chest. */
function cuirass(light: string, dark: string, trim: string): ModelBox[] {
  return [
    { from: [-5.4, 0, -5.4], to: [5.4, 10, -3.8], color: light },
    { from: [-4.6, 6, -6], to: [4.6, 9.6, -5.2], color: dark },
    { from: [-0.4, 0, -5.8], to: [0.4, 6, -5.2], color: dark },
    { from: [-5.6, -3, -5], to: [5.6, 0.4, -3.4], color: dark },
    { from: [-5.8, 9.4, -5.6], to: [5.8, 10.6, -2.6], color: trim },
    ...[-4.8, 4].flatMap((x): ModelBox[] =>
      [1, 4, 7].map((y) => ({ from: [x, y, -5.7], to: [x + 0.8, y + 0.8, -5.3], color: trim })),
    ),
    { from: [-7, 8, -3.6], to: [-4.4, 11.4, 2.4], color: light },
    { from: [4.4, 8, -3.6], to: [7, 11.4, 2.4], color: light },
  ];
}

export const BOSS_PROPS = {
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

  // The Undertaker.
  coffin: [
    { from: [-3.4, -7, 3], to: [3.4, 13, 3.8], color: WOOD.dark },
    { from: [-4.6, 3, 3.6], to: [4.6, 9, 7], color: WOOD.dark },
    { from: [-3.4, -7, 3.6], to: [3.4, 14, 7], color: WOOD.dark },
    { from: [-0.4, 0, 7], to: [0.4, 11, 7.5], color: BRASS },
    { from: [-1.8, 7, 7], to: [1.8, 7.8, 7.5], color: BRASS },
    { from: [-4.9, 4, 4.4], to: [-4.5, 7, 6], color: BRASS },
    { from: [4.5, 4, 4.4], to: [4.9, 7, 6], color: BRASS },
    ...STRAPS,
  ],
  coffinGlow: [
    { from: [-3.5, 2.6, 5], to: [-3.3, 11, 5.6], color: GLOWS },
    { from: [3.3, 2.6, 5], to: [3.5, 11, 5.6], color: GLOWS },
    { from: [-2.6, 1.6, 7.05], to: [-1, 5.6, 7.35], color: GLOWS },
    { from: [1, 1.6, 7.05], to: [2.6, 5.6, 7.35], color: GLOWS },
  ],
  topHat: [
    { from: [-3.4, 5, -3.4], to: [3.4, 5.6, 3.4], color: "#17161c" },
    { from: [-2.3, 5.6, -2.3], to: [2.3, 11.6, 2.3], color: "#1f1e26" },
    { from: [-2.4, 5.6, -2.4], to: [2.4, 6.8, 2.4], color: "#6d2a22" },
  ],
  graveSpade: [
    { from: [-0.5, FIST - 11, -0.6], to: [0.5, FIST + 6, 0.4], color: WOOD.light },
    { from: [-2.4, FIST - 18, -0.5], to: [2.4, FIST - 11, 0.3], color: IRON.light },
    { from: [-1.6, FIST - 20, -0.4], to: [1.6, FIST - 18, 0.2], color: IRON.light },
    { from: [-2.4, FIST - 18, -0.7], to: [0.6, FIST - 14, -0.4], color: "#54432e" },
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

  // The Bellringer.
  belfry: [
    { from: [-9, 11, -1.4], to: [9, 13, 1.8], color: WOOD.dark },
    { from: [-5, 12.6, -1], to: [-3.6, 20, 1.4], color: WOOD.light },
    { from: [3.6, 12.6, -1], to: [5, 20, 1.4], color: WOOD.light },
    { from: [-6.4, 19.6, -2], to: [6.4, 21, 2.4], color: WOOD.dark },
    { from: [-4.4, 21, -1.4], to: [4.4, 22.4, 1.8], color: WOOD.dark },
    { from: [-2.6, 15, -2.4], to: [2.6, 19, 2.6], color: BRASS },
    { from: [-3.4, 13.4, -3.2], to: [3.4, 15.2, 3.4], color: BRASS },
    { from: [-1, 19, -0.8], to: [1, 19.8, 1.2], color: IRON.black },
    { from: [-8.6, 6, -0.6], to: [-7.6, 11, 0.4], color: "#b9a878" },
    { from: [7.6, 5, -0.6], to: [8.6, 11, 0.4], color: "#b9a878" },
    { from: [-4.6, 1, -2.7], to: [4.6, 11, 2.7], color: "#4a3b30" },
  ],
  bellGlow: [
    { from: [-1.9, 5.4, -3.2], to: [1.9, 9.2, -2.6], color: GLOWS },
    { from: [-0.6, 12.6, -0.6], to: [0.6, 13.6, 0.8], color: GLOWS },
  ],
  clapper: [
    { from: [-0.6, FIST - 9, -0.7], to: [0.6, FIST + 5, 0.5], color: IRON.dark },
    { from: [-2.6, FIST - 14, -2.6], to: [2.6, FIST - 9, 2.6], color: IRON.black },
    { from: [-1.6, FIST - 15.4, -1.6], to: [1.6, FIST - 14, 1.6], color: IRON.dark },
  ],

  // The Sapper.
  sapperPlates: cuirass("#5e6350", "#454939", "#2c2e24"),
  kegs: [
    { from: [-5, 0, 2.4], to: [-0.4, 10, 7], color: WOOD.light },
    { from: [0.4, 0, 2.4], to: [5, 10, 7], color: WOOD.light },
    ...[1.4, 7.4].map((y): ModelBox => ({ from: [-5.2, y, 2.2], to: [5.2, y + 1, 7.2], color: IRON.black })),
    { from: [-4, 10, 3], to: [4, 12.6, 6], color: "#a03a2c" },
    { from: [-4.4, 11, 2.9], to: [4.4, 11.6, 6.1], color: IRON.black },
    ...STRAPS,
  ],
  kegGlow: [
    { from: [-3, 12.6, 4], to: [-2.2, 15, 4.8], color: GLOWS },
    { from: [2, 12.6, 4], to: [2.8, 14, 4.8], color: GLOWS },
    { from: [-3.4, 3.4, 7.05], to: [-2, 5.4, 7.4], color: GLOWS },
    { from: [2, 3.4, 7.05], to: [3.4, 5.4, 7.4], color: GLOWS },
  ],
  bundle: [
    { from: [-2, FIST - 5, -2], to: [2, FIST + 1, 2], color: "#a03a2c" },
    { from: [-2.2, FIST - 2.6, -2.2], to: [2.2, FIST - 1.6, 2.2], color: IRON.black },
    { from: [-0.3, FIST - 7, -0.3], to: [0.3, FIST - 5, 0.3], color: "#ffb84a" },
  ],

  // The Matron.
  matronDress: [
    { from: [-3.6, 0, -2.6], to: [3.6, 10.4, 2.6], color: "#5c6f7c" },
    { from: [-4.6, -5, -3.8], to: [4.6, 0.4, 3.8], color: "#5c6f7c" },
    { from: [-5.6, -11, -4.8], to: [5.6, -4.6, 4.8], color: "#4d5e6a" },
    { from: [-3.4, -10, -5.1], to: [3.4, 1, -4], color: LINEN },
    { from: [-2.6, 1, -3], to: [2.6, 9.4, -2.5], color: LINEN },
    { from: [-2, -6, -5.3], to: [1, -2, -5], color: "#7a2b22" },
    { from: [-6, 8, -2.4], to: [-3.4, 11.2, 2.4], color: LINEN },
    { from: [3.4, 8, -2.4], to: [6, 11.2, 2.4], color: LINEN },
  ],
  matronGlow: [
    { from: [-1.5, 5.4, -3.4], to: [1.5, 8.8, -2.9], color: GLOWS },
    { from: [-4.9, -2, -2], to: [-4.5, 0, -0.6], color: GLOWS },
    { from: [4.5, -2, 0.6], to: [4.9, 0, 2], color: GLOWS },
  ],
  bonnet: [
    { from: [-2.8, 4.4, -2.6], to: [2.8, 7.4, 2.8], color: "#e6e0cc" },
    { from: [-3.4, 6.6, -2], to: [3.4, 8.6, 3.4], color: "#e6e0cc" },
    { from: [-3, 1, 1], to: [3, 5, 3.4], color: LINEN },
  ],
  syringe: [
    { from: [-1.2, FIST - 8, -1.2], to: [1.2, FIST + 1, 1.2], color: "#b9d6c0" },
    { from: [-1.3, FIST - 6.4, -1.3], to: [1.3, FIST - 2, 1.3], color: "#7fd63a" },
    { from: [-1.6, FIST + 0.6, -1.6], to: [1.6, FIST + 1.6, 1.6], color: BRASS },
    { from: [-0.2, FIST - 15, -0.2], to: [0.2, FIST - 8, 0.2], color: "#dfe6e8" },
  ],

  // The Hussar, who has not let go of the merry-go-round.
  hussarPlates: [
    ...cuirass("#8c8f8a", "#7a2b2b", BRASS),
    { from: [-3.6, 2, -6.1], to: [3.6, 2.8, -5.6], color: BRASS },
    { from: [-3.6, 4.2, -6.1], to: [3.6, 5, -5.6], color: BRASS },
  ],
  merryHorse: [
    // The barrel of the horse is around the hips.
    { from: [-3.4, -6, -8.6], to: [3.4, 0, 9], color: "#e6dcc0" },
    { from: [-3.6, -1.6, -3.4], to: [3.6, 0.8, 4], color: "#a8342a" },
    { from: [-3.7, -4, -3], to: [3.7, -1.4, 3.6], color: "#2f5f8a" },
    { from: [-1.8, -2, -12.4], to: [1.8, 6.6, -7.6], color: "#e6dcc0" },
    { from: [-1.7, 4, -17], to: [1.7, 7.8, -9], color: "#e6dcc0" },
    { from: [-1.9, 4.6, -17.2], to: [1.9, 5.4, -14], color: "#a8342a" },
    { from: [-0.7, 1, -8.4], to: [0.7, 9.4, -6.6], color: BRASS },
    { from: [-1.4, 7.6, -11], to: [-0.6, 9.4, -10], color: "#e6dcc0" },
    { from: [0.6, 7.6, -11], to: [1.4, 9.4, -10], color: "#e6dcc0" },
    { from: [-0.8, -6, 8.6], to: [0.8, 0.6, 11.4], color: BRASS },
    ...[-2.8, 1.2].flatMap((x): ModelBox[] =>
      [-7.8, 6.4].map((z) => ({ from: [x, -10.4, z], to: [x + 1.6, -5.6, z + 1.6], color: "#d3c7a6" })),
    ),
    // The pole that it was fixed to, broken off.
    { from: [-0.5, -9.4, -6], to: [0.5, 12, -5], color: BRASS },
  ],
  musicBox: [
    { from: [-3.4, 0.6, 2], to: [3.4, 9.4, 6], color: "#7a2b2b" },
    { from: [-3.8, 9.2, 1.8], to: [3.8, 10.4, 6.4], color: BRASS },
    { from: [3.4, 4, 3.4], to: [5.4, 5, 4.4], color: BRASS },
    ...STRAPS,
  ],
  musicGlow: [
    ...[-2.6, -1, 0.6, 2].map(
      (x, index): ModelBox => ({ from: [x, 2, 5.9], to: [x + 0.8, 6 + (index % 2) * 1.8, 6.4], color: GLOWS }),
    ),
  ],
  busby: [
    { from: [-2.8, 4.6, -2.8], to: [2.8, 11.4, 2.8], color: "#2b241d" },
    { from: [-2.2, 11, -2.2], to: [2.2, 12.4, 2.2], color: "#2b241d" },
    { from: [2.4, 7, -1.4], to: [3.4, 13, 0.4], color: "#b4342a" },
    { from: [-2.6, 4.4, -3.1], to: [2.6, 5.2, -2.6], color: BRASS },
  ],
  lance: [
    { from: [-0.5, FIST - 26, -0.6], to: [0.5, FIST + 14, 0.4], color: "#a8342a" },
    { from: [-0.55, FIST - 10, -0.65], to: [0.55, FIST - 4, 0.45], color: "#e6dcc0" },
    { from: [-0.8, FIST - 32, -0.9], to: [0.8, FIST - 26, 0.7], color: "#dfe6e8" },
    { from: [0.4, FIST - 25, -0.3], to: [5, FIST - 20, 0.1], color: "#b4342a" },
  ],

  // The Organist.
  organPipes: [
    { from: [-6.4, -2, 2.4], to: [6.4, 5, 7], color: WOOD.dark },
    { from: [-6.8, 4.4, 2.2], to: [6.8, 5.8, 7.4], color: WOOD.pale },
    ...[-5.6, -3.6, -1.6, 0.4, 2.4, 4.4].map((x, index): ModelBox => {
      return { from: [x, 5.6, 3.4], to: [x + 1.4, 15 + Math.abs(index - 2.5) * 2.4, 5.6], color: BRASS };
    }),
    { from: [-6.6, 11, 3], to: [6.6, 12, 3.6], color: WOOD.dark },
    ...STRAPS,
  ],
  organGlow: [
    ...[-5.2, -3.2, -1.2, 0.8, 2.8, 4.8].map(
      (x): ModelBox => ({ from: [x, 6.8, 5.5], to: [x + 0.7, 8.4, 5.9], color: GLOWS }),
    ),
    { from: [-5, 0, 7.05], to: [5, 2.6, 7.4], color: GLOWS },
  ],
  tailcoat: [
    { from: [-3.4, -1, -2.6], to: [3.4, 10.5, 2.6], color: "#22212b" },
    { from: [-1.6, 1, -2.9], to: [1.6, 10, -2.5], color: LINEN },
    { from: [-1.2, 8.4, -3.3], to: [1.2, 9.8, -2.7], color: "#e6e0cc" },
    { from: [-3.4, -10, 1.6], to: [-0.4, 0, 3], color: "#22212b" },
    { from: [0.4, -10, 1.6], to: [3.4, 0, 3], color: "#22212b" },
  ],
  wig: [
    { from: [-2.7, 3.6, -2], to: [2.7, 7, 3], color: "#d8d4c6" },
    { from: [-3.4, 0.6, -0.8], to: [-2, 5, 3], color: "#d8d4c6" },
    { from: [2, 0.6, -0.8], to: [3.4, 5, 3], color: "#d8d4c6" },
    { from: [-1.6, -1.4, 2], to: [1.6, 3, 3.8], color: "#c6c1b0" },
  ],

  // The Millpond, in which everything has collected.
  pond: [
    { from: [-6, -4, -4.8], to: [6, 7, 4], color: WATER.light },
    { from: [-5, 6.6, -4.4], to: [5, 12, 3.6], color: WATER.light },
    { from: [-4.6, -6, -4], to: [4.6, -3.6, 3], color: WATER.dark },
    { from: [-6.8, 0, -3], to: [-5.8, 5.4, 2.4], color: WATER.dark },
    { from: [5.8, -1, -3], to: [6.8, 4.4, 2.4], color: WATER.dark },
    { from: [-5.6, 11.6, -3.6], to: [2, 12.8, 4], color: WATER.weed },
    { from: [-5.4, 3, -5.2], to: [-3.8, 12, -4.7], color: WATER.weed },
    { from: [3.4, -5, -5.2], to: [5, 7, -4.7], color: WATER.weed },
    { from: [-2, 12.6, -2], to: [1, 13.2, 1], color: "#6f9a4a" },
    { from: [-1, 13.2, -1], to: [0.2, 14.2, 0.2], color: "#e4c4d2" },
    // A cart wheel and a rowing oar that it has swallowed.
    { from: [-7, 2.6, 3], to: [-2, 3.8, 4.8], color: WOOD.dark },
    { from: [-7, 8.8, 3], to: [-2, 10, 4.8], color: WOOD.dark },
    { from: [-8, 3.6, 3], to: [-6.8, 9, 4.8], color: WOOD.dark },
    { from: [-2.2, 3.6, 3], to: [-1, 9, 4.8], color: WOOD.dark },
    { from: [3, 4, 3.4], to: [4, 19, 4.4], color: WOOD.light },
    { from: [2.4, 16, 3.5], to: [4.6, 21, 4.3], color: WOOD.light },
  ],
  pondGlow: [
    { from: [-3, -0.6, -5.3], to: [2.8, 4.8, -4.7], color: GLOWS },
    { from: [-1.6, 7.6, -4.9], to: [0.4, 9.6, -4.3], color: GLOWS },
  ],
  wetArm: [
    { from: [-2.4, -4, -2.4], to: [2.4, 2.6, 2.4], color: WATER.light },
    { from: [-2, -9, -2], to: [2, -4, 2], color: WATER.dark },
    { from: [-3, FIST - 1, -3], to: [3, -9, 3], color: WATER.light },
    { from: [-2.6, -8, -2.5], to: [-1, 1, -2.1], color: WATER.weed },
    { from: [1, FIST, 2.6], to: [2.6, -3, 3.2], color: WATER.weed },
  ],

  // Big Bertha.
  berthaPlates: [
    ...cuirass("#6a6a62", "#4c4d46", IRON.black),
    { from: [-7, -4, -6.6], to: [7, 9, -5.6], color: "#7a7a70" },
    { from: [-6, 1, -6.9], to: [-2, 7, -6.5], color: IRON.rust },
    { from: [2, 6, -7], to: [5, 7.4, -6.5], color: IRON.black },
    { from: [-7.4, 8.6, -6.8], to: [7.4, 10, -5], color: IRON.dark },
  ],
  shellRack: [
    { from: [-5.6, -1, 2], to: [5.6, 1, 7.4], color: IRON.dark },
    ...[-4.2, 0, 4.2].flatMap((x): ModelBox[] => [
      { from: [x - 1.5, 1, 3], to: [x + 1.5, 8, 6], color: BRASS },
      { from: [x - 1.4, 8, 3.1], to: [x + 1.4, 11, 5.9], color: IRON.dark },
      { from: [x - 0.8, 11, 3.7], to: [x + 0.8, 12.6, 5.3], color: IRON.black },
    ]),
    { from: [-5.8, 5, 2], to: [5.8, 6, 6.6], color: LEATHER },
    ...STRAPS,
  ],
  shellGlow: [
    ...[-4.2, 0, 4.2].map((x): ModelBox => ({ from: [x - 0.8, 2, 5.9], to: [x + 0.8, 4.4, 6.4], color: GLOWS })),
    { from: [-4.6, 0, 7.3], to: [4.6, 0.7, 7.7], color: GLOWS },
  ],
  gunWheels: [
    ...[-8, 6.4].flatMap((x): ModelBox[] => [
      { from: [x, -9, -4.6], to: [x + 1.6, -1, 4.6], color: WOOD.dark },
      { from: [x, -10, -2.6], to: [x + 1.6, 0, 2.6], color: WOOD.dark },
      { from: [x - 0.1, -6.4, -1.4], to: [x + 1.7, -3.6, 1.4], color: IRON.light },
    ]),
    { from: [-7, -5.6, -0.8], to: [7, -4.4, 0.8], color: IRON.black },
  ],
  howitzer: [
    { from: [-3.2, -7, -3.2], to: [3.2, 3, 3.2], color: IRON.dark },
    { from: [-3.6, -5, -3.6], to: [3.6, -3, 3.6], color: IRON.black },
    { from: [-2.4, -20, -2.4], to: [2.4, -7, 2.4], color: IRON.light },
    { from: [-3, -23, -3], to: [3, -19.6, 3], color: IRON.dark },
    { from: [-1.7, -23.2, -1.7], to: [1.7, -22.6, 1.7], color: "#0d0d0a" },
    { from: [-2.6, -13, 2], to: [2.6, -4, 4], color: IRON.rust },
  ],

  // The Baron.
  radialEngine: [
    { from: [-3, 1.4, 2.2], to: [3, 9.4, 5], color: IRON.dark },
    ...[
      [-1, 9],
      [-1, -0.4],
      [-5, 4.4],
      [3, 4.4],
      [-4, 7.6],
      [2, 7.6],
      [-4, 1.2],
      [2, 1.2],
    ].map(([x = 0, y = 0]): ModelBox => ({ from: [x, y, 2.6], to: [x + 2, y + 2.2, 4.6], color: IRON.light })),
    { from: [-1, 4.4, 5], to: [1, 6.4, 6.6], color: BRASS },
    ...STRAPS,
  ],
  engineGlow: [
    { from: [-2.6, 2.4, 4.9], to: [-1.4, 3.6, 5.3], color: GLOWS },
    { from: [1.4, 2.4, 4.9], to: [2.6, 3.6, 5.3], color: GLOWS },
    { from: [-2.6, 7.2, 4.9], to: [-1.4, 8.4, 5.3], color: GLOWS },
    { from: [1.4, 7.2, 4.9], to: [2.6, 8.4, 5.3], color: GLOWS },
  ],
  /** Turns behind it. */
  propeller: [
    { from: [-1.1, -11, -0.3], to: [1.1, 11, 0.3], color: WOOD.pale },
    { from: [-1.2, 8.6, -0.35], to: [1.2, 11.2, 0.35], color: "#a8342a" },
    { from: [-1.2, -11.2, -0.35], to: [1.2, -8.6, 0.35], color: "#a8342a" },
    { from: [-1.3, -1.3, -0.5], to: [1.3, 1.3, 1], color: BRASS },
  ],
  tornWings: [
    { from: [-20, 9, -1], to: [-3, 9.8, 4.4], color: "#9c2f27" },
    { from: [3, 9, -1], to: [17, 9.8, 4.4], color: "#9c2f27" },
    { from: [-23, 9.1, 0.6], to: [-20, 9.7, 3.6], color: "#7c251f" },
    { from: [17, 9.1, -0.6], to: [19, 9.7, 1.6], color: "#7c251f" },
    { from: [-18, 3, -0.6], to: [-3.4, 3.7, 3.6], color: "#8a2a23" },
    { from: [3.4, 3, -0.6], to: [13, 3.7, 3.6], color: "#8a2a23" },
    ...[-14, -7, 7, 12].map((x): ModelBox => ({ from: [x, 3.6, 0.6], to: [x + 0.6, 9, 1.4], color: WOOD.light })),
    { from: [-17, 9.75, 0], to: [-11, 9.95, 3.6], color: "#d8d0b4" },
    { from: [9, 9.75, 0], to: [15, 9.95, 3.6], color: "#d8d0b4" },
  ],
  flyingHelmet: [
    { from: [-2.4, 2, -1.6], to: [2.4, 6.4, 2.5], color: "#4d3826" },
    { from: [-2.4, 5, -2.6], to: [2.4, 6.4, 0], color: "#4d3826" },
    { from: [-2.2, 4.4, -2.9], to: [-0.2, 5.9, -2.3], color: BRASS },
    { from: [0.2, 4.4, -2.9], to: [2.2, 5.9, -2.3], color: BRASS },
    { from: [-2.6, -0.6, -2.6], to: [2.6, 1.4, 2.6], color: "#c9a23a" },
    { from: [1, -7, 2.2], to: [2.6, 0.6, 3.2], color: "#c9a23a" },
  ],

  // The Boilerman.
  boilerPlates: [
    ...cuirass("#7c5a3c", "#5c3f2a", BRASS),
    { from: [-3.4, 1, -6.8], to: [3.4, 6.4, -5.6], color: IRON.black },
    { from: [-4, 0.4, -6.4], to: [4, 1.2, -5.4], color: BRASS },
    { from: [-4, 6.2, -6.4], to: [4, 7, -5.4], color: BRASS },
  ],
  steamBoiler: [
    { from: [-6, -3, -3.4], to: [6, 12, 6], color: "#6b4a30" },
    { from: [-5, 12, -2.6], to: [5, 14, 5], color: "#6b4a30" },
    ...[-2, 4, 10].map((y): ModelBox => ({ from: [-6.3, y, -3.7], to: [6.3, y + 1, 6.3], color: BRASS })),
    { from: [-5, 13, 1], to: [-2.4, 21, 3.6], color: IRON.black },
    { from: [2.4, 13, 1], to: [5, 19, 3.6], color: IRON.black },
    { from: [-5.3, 20, 0.7], to: [-2.1, 21.4, 3.9], color: COPPER },
    { from: [2.1, 18, 0.7], to: [5.3, 19.4, 3.9], color: COPPER },
    { from: [6, 5, 0], to: [8, 6, 4], color: COPPER },
    { from: [7, 5, 0], to: [8, 11, 1], color: COPPER },
  ],
  boilerGlow: [
    ...[-2, -0.2, 1.6].map((x): ModelBox => ({ from: [x, 1, 6], to: [x + 1, 8.4, 6.5], color: GLOWS })),
    { from: [-2.6, 2, -3.9], to: [2.6, 3.2, -3.4], color: GLOWS },
    { from: [-2.6, 4.4, -3.9], to: [2.6, 5.6, -3.4], color: GLOWS },
    { from: [-4.6, 21.2, 1.4], to: [-2.8, 21.7, 3.2], color: GLOWS },
    { from: [2.8, 19.2, 1.4], to: [4.6, 19.7, 3.2], color: GLOWS },
  ],
  wrench: [
    { from: [-1, FIST - 13, -1], to: [1, FIST + 4, 1], color: IRON.light },
    { from: [-3.4, FIST - 17, -1.1], to: [3.4, FIST - 13, 1.1], color: IRON.dark },
    { from: [-3.4, FIST - 21, -1.1], to: [-1.2, FIST - 17, 1.1], color: IRON.dark },
    { from: [1.2, FIST - 20, -1.1], to: [3.4, FIST - 17, 1.1], color: IRON.dark },
  ],

  // Saint Elmo, who came off a mast in a storm.
  mast: [
    { from: [-1, -4, 2.2], to: [1, 24, 4], color: WOOD.dark },
    { from: [-10, 15, 2.4], to: [10, 16.2, 3.6], color: WOOD.light },
    { from: [-9, 8, 3], to: [-1, 15, 3.4], color: "#b9b5a0" },
    { from: [2, 5, 3], to: [8.4, 15, 3.4], color: "#a7a38e" },
    { from: [-7, 4, 3.1], to: [-3, 8, 3.5], color: "#b9b5a0" },
    { from: [-1.6, 23, 1.8], to: [1.6, 24.4, 4.4], color: BRASS },
    ...STRAPS,
  ],
  oilskin: [
    { from: [-3.6, -8, -2.7], to: [3.6, 10.5, 2.7], color: "#4a5a5e" },
    { from: [-4.6, -10, -3], to: [-1, 2, 3.2], color: "#3d4b50" },
    { from: [1, -10, -3], to: [4.6, 2, 3.2], color: "#3d4b50" },
    { from: [-4.4, 8, -3], to: [4.4, 11, 3], color: "#3d4b50" },
    { from: [-2.4, 4.4, -3.1], to: [2.4, 10, -2.6], color: "#26343a" },
  ],
  stormGlow: [
    { from: [-1.8, 5.4, -3.5], to: [1.8, 9, -3], color: GLOWS },
    { from: [-10.4, 16.2, 2.6], to: [-9.6, 19.4, 3.4], color: GLOWS },
    { from: [9.6, 16.2, 2.6], to: [10.4, 18.6, 3.4], color: GLOWS },
    { from: [-0.4, 24.4, 2.7], to: [0.4, 28, 3.5], color: GLOWS },
    { from: [-1.6, 26, 2.8], to: [-0.4, 26.8, 3.4], color: GLOWS },
    { from: [0.4, 25, 2.8], to: [1.8, 25.6, 3.4], color: GLOWS },
  ],
  southwester: [
    { from: [-2.4, 4.6, -2.4], to: [2.4, 7.2, 2.4], color: "#3d4b50" },
    { from: [-3.4, 4.2, -3.4], to: [3.4, 4.9, 4.8], color: "#4a5a5e" },
  ],

  // The Colossus, of whom there are several.
  manyBodies: [
    { from: [-6, -2, -4], to: [6, 12, 4], color: "#66734f" },
    { from: [-7, 4, -4.4], to: [-1, 11, -3], color: "#8e9a72" },
    { from: [1, -1, -4.6], to: [6.6, 5, -3], color: "#7d8a64" },
    { from: [-6.6, -3, -4.2], to: [-1, 3, -3], color: "#66664e" },
    { from: [2, 5.6, -4.4], to: [6.4, 11.4, -3], color: "#a39b84" },
    { from: [-5.6, 0, 3.4], to: [5.6, 11, 5.4], color: "#4b463a" },
    // The other heads.
    { from: [-9, 10, -2.6], to: [-5.4, 13.6, 1.2], color: "#8e9a72" },
    { from: [-8.6, 11.4, -2.9], to: [-7.6, 12.4, -2.5], color: "#1d1a14" },
    { from: [-6.8, 11.4, -2.9], to: [-5.8, 12.4, -2.5], color: "#1d1a14" },
    { from: [-8.4, 10.3, -2.8], to: [-6, 10.9, -2.5], color: BONE },
    { from: [5.6, 11, -2], to: [8.8, 14.2, 1.6], color: "#7d8a64" },
    { from: [6, 12.2, -2.3], to: [6.8, 13, -1.9], color: "#1d1a14" },
    { from: [7.6, 12.2, -2.3], to: [8.4, 13, -1.9], color: "#1d1a14" },
    // The other arms reach out of its sides.
    { from: [-10, 1.4, -6], to: [-5.6, 3, -4.4], color: "#8e9a72" },
    { from: [-10.4, 1.2, -9.4], to: [-9, 2.8, -5.6], color: "#8e9a72" },
    { from: [5.8, -0.6, -8.6], to: [7.4, 1, -3.4], color: "#7d8a64" },
    // Stitched with rope.
    ...[-2.4, 0.4, 3.2, 6, 8.8].map(
      (y): ModelBox => ({ from: [-1.4, y, -4.9], to: [1.4, y + 0.6, -4.3], color: "#b9a878" }),
    ),
  ],
  heartGlow: [
    { from: [-2.4, 4.8, -5.1], to: [2.4, 9.6, -4.5], color: GLOWS },
    { from: [-3.4, 6.4, -4.8], to: [3.4, 7.8, -4.3], color: GLOWS },
  ],

  // General Winter.
  winterPlates: [
    ...cuirass(ICE.light, ICE.dark, ICE.deep),
    { from: [-6, 9, -6.4], to: [-4, 15, -4], color: ICE.light },
    { from: [4, 9, -6.4], to: [6, 14, -4], color: ICE.light },
    ...[-5, -2.6, 0, 2.4, 4.4].map(
      (x, index): ModelBox => ({
        from: [x - 0.6, -7 + (index % 2) * 1.8, -5],
        to: [x + 0.6, -2.6, -3.8],
        color: ICE.light,
      }),
    ),
  ],
  greatcoat: [
    { from: [-4, -11, -3], to: [4, 10.6, 3], color: "#77808a" },
    { from: [-5.2, -12, -3.6], to: [-0.4, -2, 3.8], color: "#6a727c" },
    { from: [0.4, -12, -3.6], to: [5.2, -2, 3.8], color: "#6a727c" },
    { from: [-5.4, 7.6, -3.8], to: [5.4, 11.8, 3.8], color: FUR },
    { from: [-4.2, 0.6, -3.3], to: [4.2, 2, 3.3], color: LEATHER },
    { from: [-7, 9.4, -2], to: [-4.6, 12, 2.4], color: "#e9f2f5" },
    { from: [4.6, 9.4, -2], to: [7, 12, 2.4], color: "#e9f2f5" },
  ],
  frostPack: [
    { from: [-4.6, 0, 2.6], to: [4.6, 11, 6.4], color: ICE.dark },
    { from: [-4, 11, 3], to: [-1.6, 19, 5.4], color: ICE.light },
    { from: [-1, 11, 3.4], to: [1.4, 22, 5.8], color: ICE.dark },
    { from: [2, 11, 3], to: [4.2, 17, 5.2], color: ICE.light },
    { from: [-6.4, 6, 3.4], to: [-4.4, 13, 5.4], color: ICE.light },
    { from: [4.4, 4, 3.4], to: [6.4, 11, 5.4], color: ICE.light },
  ],
  frostGlow: [
    { from: [-2.6, 2.4, 6.2], to: [2.6, 8.6, 6.8], color: GLOWS },
    { from: [-0.4, 14, 5.7], to: [0.8, 20, 6.1], color: GLOWS },
  ],
  furHat: [
    { from: [-3, 4.4, -3], to: [3, 8, 3], color: FUR },
    { from: [-3.4, 1, -1.4], to: [-2.2, 5, 2.4], color: FUR },
    { from: [2.2, 1, -1.4], to: [3.4, 5, 2.4], color: FUR },
    { from: [-2.8, 7.6, -2.8], to: [2.8, 8.8, 2.8], color: "#e9f2f5" },
    { from: [-1.6, -4, -2.8], to: [1.6, 1.6, -1.6], color: "#e9f2f5" },
    { from: [-1, -6.4, -2.6], to: [1, -4, -1.8], color: ICE.light },
  ],
  halberd: [
    { from: [-0.6, FIST - 22, -0.7], to: [0.6, FIST + 14, 0.5], color: ICE.deep },
    { from: [-0.5, FIST - 23, -6.6], to: [0.5, FIST - 13, 0], color: ICE.light },
    { from: [-0.55, FIST - 21, -8], to: [0.55, FIST - 15, -6.4], color: "#f4fbfd" },
    { from: [-0.5, FIST - 29, -0.7], to: [0.5, FIST - 22, 0.7], color: ICE.light },
  ],

  // The Miller, whose mill it was.
  millstone: [
    { from: [-6, -2, -6.4], to: [6, 10, -4.4], color: "#8c897c" },
    { from: [-7.4, 0, -6.2], to: [7.4, 8, -4.6], color: "#8c897c" },
    { from: [-4, -3.6, -6.2], to: [4, 11.6, -4.6], color: "#8c897c" },
    { from: [-1.6, 2.4, -6.8], to: [1.6, 5.6, -6.2], color: IRON.black },
    ...[-5, -2.8, 2, 4.2].map((x): ModelBox => ({ from: [x, -1, -6.6], to: [x + 0.7, 9, -6.3], color: "#6d6a5e" })),
    { from: [-7, 9, -5], to: [-4.4, 11.6, 2], color: IRON.black },
    { from: [4.4, 9, -5], to: [7, 11.6, 2], color: IRON.black },
  ],
  smock: [
    { from: [-4, -8, -2.8], to: [4, 10.6, 2.8], color: "#d9d3c0" },
    { from: [-4.8, -10, -3.2], to: [4.8, -3, 3.3], color: "#c9c2ad" },
    { from: [-4.2, 0.4, -3.1], to: [4.2, 1.8, 3.1], color: LEATHER },
    { from: [-2, -6, -3.4], to: [2.4, -1, -3], color: FLESH },
    { from: [-6, 8, -2.8], to: [6, 12, 3], color: "#d9d3c0" },
    // Two sacks that he has never put down.
    { from: [-9, 10, -2.6], to: [-4, 15, 3], color: "#b9a878" },
    { from: [4, 10, -2.6], to: [9, 14.4, 3], color: "#b9a878" },
    { from: [-7, 15, -0.8], to: [-6, 16.6, 1], color: "#b9a878" },
  ],
  millHeart: [
    { from: [-3.4, 0.6, 2.6], to: [3.4, 10, 5.6], color: WOOD.dark },
    { from: [-3.7, 4.6, 2.4], to: [3.7, 5.8, 5.8], color: IRON.black },
    { from: [-0.9, 4, 5.4], to: [0.9, 6.4, 8.6], color: IRON.dark },
  ],
  millGlow: [
    { from: [-2.8, 1.2, 5.5], to: [2.8, 4.2, 6], color: GLOWS },
    { from: [-2.8, 6.2, 5.5], to: [2.8, 9.4, 6], color: GLOWS },
  ],
  /** The sails of the mill. They turn. */
  millSails: [
    { from: [-0.7, -20, -0.5], to: [0.7, 20, 0.5], color: WOOD.dark },
    { from: [-20, -0.7, -0.5], to: [20, 0.7, 0.5], color: WOOD.dark },
    { from: [0.7, 5, -0.2], to: [5, 19.4, 0.1], color: LINEN },
    { from: [-5, -19.4, -0.2], to: [-0.7, -5, 0.1], color: LINEN },
    { from: [5, -5, -0.2], to: [19.4, -0.7, 0.1], color: LINEN },
    { from: [-19.4, 0.7, -0.2], to: [-5, 5, 0.1], color: "#b9a37a" },
    { from: [-1.6, -1.6, -0.8], to: [1.6, 1.6, 1.2], color: IRON.black },
    ...[7, 11, 15].flatMap((away): ModelBox[] => [
      { from: [0, away, -0.4], to: [5.2, away + 0.5, 0.3], color: WOOD.light },
      { from: [-5.2, -away, -0.4], to: [0, -away + 0.5, 0.3], color: WOOD.light },
      { from: [away, -5.2, -0.4], to: [away + 0.5, 0, 0.3], color: WOOD.light },
      { from: [-away, 0, -0.4], to: [-away + 0.5, 5.2, 0.3], color: WOOD.light },
    ]),
  ],
  millersHat: [
    { from: [-2.6, 4.6, -2.6], to: [2.6, 7.4, 2.8], color: "#d9d3c0" },
    { from: [-2.2, 7.2, -1.6], to: [2.6, 9.6, 3.8], color: "#c9c2ad" },
    { from: [0.6, 8, 2.6], to: [2.6, 9.6, 6.4], color: "#c9c2ad" },
  ],
  reaper: [
    { from: [-0.6, FIST - 20, -0.7], to: [0.6, FIST + 16, 0.5], color: WOOD.dark },
    { from: [-0.4, FIST - 20, -10], to: [0.4, FIST - 16.6, 0.6], color: "#c3cbce" },
    { from: [-0.4, FIST - 18.4, -16], to: [0.4, FIST - 15.6, -10], color: "#c3cbce" },
    { from: [-0.3, FIST - 16.4, -20], to: [0.3, FIST - 14.4, -16], color: "#eef3f4" },
    { from: [-0.45, FIST - 17.2, -10], to: [0.45, FIST - 16.4, 0.4], color: "#eef3f4" },
  ],
} as const satisfies Readonly<Record<string, readonly ModelBox[]>>;
