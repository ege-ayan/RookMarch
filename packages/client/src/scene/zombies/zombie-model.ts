import type { ModelBox } from "../solid/box-model.ts";

/** Voxels are as large as those of soldiers, and so are the lengths between joints. */

/** What the dead were before they got up again. */
export const Dress = {
  fieldGrey: 0,
  shirt: 1,
  apron: 2,
  coat: 3,
  /** For a ball at the turn of the year. */
  tails: 4,
  gown: 5,
  livery: 6,
  nightshirt: 7,
  /** Of the sort that a driver of the players could have worn. */
  olive: 8,
} as const;
export type Dress = (typeof Dress)[keyof typeof Dress];
export const DRESSES: readonly Dress[] = Object.values(Dress);

/** The rigid parts that every one of them has, and that can come off. */
export type ZombiePart = "head" | "jaw" | "eyes" | "arm" | "thigh" | "shin" | "stump" | "helmet";

/** The parts that look alike on all of them, but for their colour. */
export const PlainPart = { head: "head", jaw: "jaw", thigh: "thigh", shin: "shin", stump: "stump" } as const;

/** Those that do not. */
export const VariedPart = {
  torso: "torso",
  helmet: "helmet",
  eyes: "eyes",
  hips: "hips",
  rightArm: "rightArm",
  arm: "arm",
} as const;

const SKIN = { light: "#8e9a72", dark: "#66734f", rot: "#4c5638" } as const;
const FLESH = "#5c1f1c";
const BONE = "#cfc6a4";
const MUD = "#40362a";

export const ZOMBIE_PARTS: Readonly<Record<ZombiePart, readonly ModelBox[]>> = {
  head: [
    { from: [-1, 0, -1], to: [1, 1, 1], color: SKIN.dark },
    { from: [-2, 1.6, -2], to: [2, 5.4, 2], color: SKIN.light },
    { from: [-2, 1, -0.6], to: [2, 1.6, 2], color: SKIN.dark },
    // Deep sockets under the brow.
    { from: [-1.7, 2.9, -2.08], to: [-0.4, 4.1, -1.9], color: "#1d1a14" },
    { from: [0.4, 2.9, -2.08], to: [1.7, 4.1, -1.9], color: "#1d1a14" },
    { from: [-0.4, 2.3, -2.1], to: [0.4, 3.1, -1.9], color: SKIN.rot },
    { from: [-1.2, 1.6, -2.12], to: [1.2, 2, -1.9], color: BONE },
    // A piece of the skull is bare, and some hair is left.
    { from: [0.6, 4.4, -2.05], to: [2.05, 5.5, -0.4], color: BONE },
    { from: [-2.1, 4.8, -1.2], to: [0.4, 5.7, 2.1], color: "#2c261c" },
    { from: [-2.12, 2.4, 0.4], to: [-1.95, 4.2, 1.6], color: FLESH },
  ],
  jaw: [
    { from: [-1.7, -0.8, -3], to: [1.7, 0, 0], color: SKIN.dark },
    { from: [-1.2, 0, -2.9], to: [1.2, 0.35, -2.5], color: BONE },
  ],
  eyes: [
    { from: [-1.35, 3.2, -2.2], to: [-0.7, 3.8, -2.05], color: "#ffffff" },
    { from: [0.7, 3.2, -2.2], to: [1.35, 3.8, -2.05], color: "#ffffff" },
  ],
  arm: armIn("#5a5848"),
  thigh: [
    { from: [-1.3, -7, -1.4], to: [1.3, 1, 1.4], color: MUD },
    { from: [-1.35, -5.5, -1.45], to: [0.2, -3.8, 0], color: SKIN.dark },
  ],
  shin: [
    { from: [-1.1, -2.6, -1.1], to: [1.1, 0.5, 1.1], color: MUD },
    { from: [-0.8, -4.4, -0.8], to: [0.8, -2.6, 0.8], color: SKIN.light },
    { from: [-1.3, -6, -2.3], to: [1.3, -4.2, 1.3], color: "#2b2219" },
  ],
  stump: [
    { from: [-1.3, -1.8, -1.4], to: [1.3, 1, 1.4], color: MUD },
    { from: [-1, -2.5, -1.1], to: [1, -1.8, 1.1], color: FLESH },
    { from: [-0.35, -3.4, -0.35], to: [0.35, -2.5, 0.35], color: BONE },
  ],
  helmet: [
    { from: [-2.3, 4.6, -2.3], to: [2.3, 6.9, 2.3], color: "#4f564e" },
    { from: [-2.6, 4, -3], to: [2.6, 4.8, 2.6], color: "#454b44" },
    { from: [-2.7, 3, -1], to: [-2.2, 4.6, 2.7], color: "#454b44" },
    { from: [2.2, 3, -1], to: [2.7, 4.6, 2.7], color: "#454b44" },
    { from: [-2.6, 2.8, 2.2], to: [2.6, 4.6, 2.8], color: "#454b44" },
  ],
};

/** In a torn sleeve of this colour. */
function armIn(sleeve: string): ModelBox[] {
  return [
    { from: [-1, -3, -1], to: [1, 1, 1], color: sleeve },
    { from: [-1.1, -4, -0.4], to: [0.2, -2.6, 1.1], color: sleeve },
    { from: [-0.75, -7.4, -0.75], to: [0.75, -3, 0.75], color: SKIN.light },
    { from: [-0.8, -5.6, -0.82], to: [0.1, -4.4, 0], color: FLESH },
    { from: [-0.9, -9.2, -0.5], to: [-0.4, -7.2, 0.4], color: SKIN.dark },
    { from: [-0.2, -9.6, -0.5], to: [0.3, -7.2, 0.4], color: SKIN.dark },
    { from: [0.5, -9.1, -0.5], to: [0.95, -7.2, 0.4], color: SKIN.dark },
  ];
}

export const ARMS: Readonly<Record<Dress, readonly ModelBox[]>> = {
  [Dress.fieldGrey]: armIn("#555c55"),
  [Dress.shirt]: armIn("#a39b84"),
  [Dress.apron]: armIn("#4e5a66"),
  [Dress.coat]: armIn("#4b463a"),
  [Dress.tails]: armIn("#1c1b22"),
  [Dress.gown]: armIn(SKIN.light),
  [Dress.livery]: armIn("#7a2230"),
  [Dress.nightshirt]: armIn("#b9b7a6"),
  [Dress.olive]: armIn("#626847"),
};

/** Bare ribs show through a hole in most of what they wear. */
const RIBS: readonly ModelBox[] = [
  { from: [0.4, 3.6, -2.15], to: [2.7, 7.6, -1.9], color: FLESH },
  ...[4, 5.2, 6.4].map((up): ModelBox => ({ from: [0.5, up, -2.35], to: [2.6, up + 0.5, -2], color: BONE })),
];

export const TORSOS: Readonly<Record<Dress, readonly ModelBox[]>> = {
  [Dress.fieldGrey]: [
    { from: [-3, -2, -2], to: [3, 10, 2], color: "#59605a" },
    { from: [-3.2, 1, -2.2], to: [3.2, 2.2, 2.2], color: "#2e2820" },
    { from: [-3.2, 8, -2.2], to: [-1, 10.2, 2.2], color: "#4b524c" },
    { from: [-1.2, 9, -2.3], to: [1.2, 10.4, -1.8], color: "#3a4039" },
    { from: [-2.6, 2.4, -2.25], to: [-1.8, 9, -1.9], color: "#2e2820" },
    ...RIBS,
  ],
  [Dress.shirt]: [
    { from: [-3, 0, -2], to: [3, 10, 2], color: "#a39b84" },
    { from: [-3.1, 0, -2.1], to: [3.1, 1.2, 2.1], color: "#3a3226" },
    { from: [-2.2, 1.2, -2.15], to: [-1.5, 10, 2.15], color: "#4d3a28" },
    { from: [1.5, 1.2, -2.15], to: [2.2, 10, 2.15], color: "#4d3a28" },
    { from: [-1.6, 5, -2.2], to: [1.2, 9.4, -1.9], color: FLESH },
  ],
  [Dress.apron]: [
    { from: [-3, 0, -2], to: [3, 10, 2], color: "#4e5a66" },
    { from: [-2.4, -3, -2.4], to: [2.4, 7.6, -1.95], color: "#b0a78c" },
    { from: [-1.6, -1.6, -2.55], to: [1.3, 4.4, -2.35], color: "#6d2a22" },
    { from: [-3.1, 2.6, -2.1], to: [3.1, 3.3, 2.1], color: "#b0a78c" },
  ],
  [Dress.coat]: [
    { from: [-3.1, -4, -2.1], to: [3.1, 10, 2.2], color: "#4b463a" },
    { from: [-3.3, 8.4, -2.4], to: [3.3, 10.6, 2.5], color: "#3b372d" },
    { from: [-0.3, -4, -2.3], to: [0.3, 8.6, -2], color: "#2a261f" },
    { from: [-3.3, 2, -2.3], to: [3.3, 3, 2.4], color: "#2a261f" },
    ...RIBS,
  ],
  [Dress.tails]: [
    { from: [-3, 0, -2], to: [3, 10, 2], color: "#1c1b22" },
    { from: [-1.3, 2.6, -2.25], to: [1.3, 10, -1.95], color: "#cfc8b4" },
    { from: [-1.1, 3, -2.4], to: [0.8, 6.4, -2.2], color: "#6d2a22" },
    { from: [-1, 9.1, -2.6], to: [1, 10, -2.2], color: "#e6e0cc" },
    { from: [-2.2, 5, -2.35], to: [-1.2, 10, -2.1], color: "#2b2933" },
    { from: [1.2, 5, -2.35], to: [2.2, 10, -2.1], color: "#2b2933" },
    { from: [-2.9, -5.6, 1.1], to: [-0.3, 0.2, 2.2], color: "#1c1b22" },
    { from: [0.3, -4.4, 1.1], to: [2.9, 0.2, 2.2], color: "#1c1b22" },
  ],
  [Dress.gown]: [
    { from: [-2.8, 0, -1.9], to: [2.8, 8.8, 1.9], color: "#8a5a62" },
    { from: [-2.6, 8.8, -1.7], to: [2.6, 10.2, 1.7], color: SKIN.light },
    { from: [-1.7, 8.7, -2.2], to: [1.7, 9.3, -1.8], color: "#e6e0cc" },
    { from: [-3.4, -4, -2.7], to: [3.4, 0.6, 2.7], color: "#7a4c55" },
    { from: [-4, -8, -3.3], to: [2.4, -3.6, 3.3], color: "#8a5a62" },
    { from: [2.4, -6.2, -3], to: [4, -3.6, 3.2], color: "#7a4c55" },
    { from: [-2, 2, -2.15], to: [0.6, 5.4, -1.85], color: FLESH },
    { from: [-2.9, 0, -2.1], to: [2.9, 1, 2.1], color: "#c9a24a" },
  ],
  [Dress.livery]: [
    { from: [-3, 0, -2], to: [3, 10, 2], color: "#7a2230" },
    { from: [-3.1, 0, -2.1], to: [3.1, 1, 2.1], color: "#26190f" },
    { from: [-1.6, 9, -2.2], to: [1.6, 10.6, 2.2], color: "#c9a24a" },
    { from: [-3.4, 9.2, -1.6], to: [-2, 10.5, 1.6], color: "#c9a24a" },
    { from: [2, 9.2, -1.6], to: [3.4, 10.5, 1.6], color: "#c9a24a" },
    ...[2, 3.8, 5.6, 7.4].flatMap((y): ModelBox[] =>
      [-1.7, 1.1].map((x) => ({ from: [x, y, -2.35], to: [x + 0.6, y + 0.6, -1.95], color: "#c9a24a" })),
    ),
    { from: [-0.9, 2.4, -2.2], to: [0.9, 6, -1.95], color: FLESH },
  ],
  [Dress.nightshirt]: [
    { from: [-3, -5, -2.1], to: [3, 10, 2.1], color: "#b9b7a6" },
    ...[-2.6, -1.4, -0.2, 1, 2.2].map(
      (x): ModelBox => ({ from: [x, -5.1, -2.2], to: [x + 0.4, 10, 2.2], color: "#5a6a86" }),
    ),
    { from: [-3.3, -8.4, -2.3], to: [1, -4.8, 2.3], color: "#aeac9b" },
    { from: [-1, 9, -2.4], to: [1, 10.3, -1.9], color: "#8d8b7c" },
  ],
  [Dress.olive]: [
    { from: [-3, -1, -2], to: [3, 10, 2], color: "#6b7050" },
    { from: [-3.2, 1, -2.2], to: [3.2, 2.2, 2.2], color: "#3a3324" },
    { from: [-2.5, 6, -2.3], to: [-0.6, 8.4, -1.95], color: "#5c6144" },
    { from: [0.6, 6, -2.3], to: [2.5, 8.4, -1.95], color: "#5c6144" },
    { from: [-1.4, 9, -2.3], to: [1.4, 10.3, 2.2], color: "#5c6144" },
  ],
};
