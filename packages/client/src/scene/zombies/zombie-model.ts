import type { ModelBox } from "../solid/box-model.ts";

/** Voxels are as large as those of soldiers, and so are the lengths between joints. */

/** What the dead were before they got up again. */
export const Dress = { tunic: 0, shirt: 1, apron: 2, coat: 3 } as const;
export type Dress = (typeof Dress)[keyof typeof Dress];
export const DRESSES: readonly Dress[] = Object.values(Dress);

/** A helmet of any army that ever dug in here. */
export const Headgear = { bowl: 0, brimmed: 1, crested: 2 } as const;
export type Headgear = (typeof Headgear)[keyof typeof Headgear];
export const HEADGEAR: readonly Headgear[] = Object.values(Headgear);

/** The rigid parts that every one of them has, and that can come off. */
/** The parts that do not look alike on all of them. */
export const VariedPart = {
  torso: "torso",
  helmet: "helmet",
  eyes: "eyes",
  hips: "hips",
  rightArm: "rightArm",
  arm: "arm",
} as const;

export type ZombiePart = "head" | "jaw" | "eyes" | "arm" | "thigh" | "shin" | "stump";

const SKIN = { light: "#8e9a72", dark: "#66734f", rot: "#4c5638" } as const;
const FLESH = "#5c1f1c";
const BONE = "#cfc6a4";
const RAGS = "#5a5848";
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
  arm: [
    { from: [-1, -3, -1], to: [1, 1, 1], color: RAGS },
    { from: [-1.1, -4, -0.4], to: [0.2, -2.6, 1.1], color: RAGS },
    { from: [-0.75, -7.4, -0.75], to: [0.75, -3, 0.75], color: SKIN.light },
    { from: [-0.8, -5.6, -0.82], to: [0.1, -4.4, 0], color: FLESH },
    { from: [-0.9, -9.2, -0.5], to: [-0.4, -7.2, 0.4], color: SKIN.dark },
    { from: [-0.2, -9.6, -0.5], to: [0.3, -7.2, 0.4], color: SKIN.dark },
    { from: [0.5, -9.1, -0.5], to: [0.95, -7.2, 0.4], color: SKIN.dark },
  ],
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
};

/** Bare ribs show through a hole in most of what they wear. */
const RIBS: readonly ModelBox[] = [
  { from: [0.4, 3.6, -2.15], to: [2.7, 7.6, -1.9], color: FLESH },
  ...[4, 5.2, 6.4].map((up): ModelBox => ({ from: [0.5, up, -2.35], to: [2.6, up + 0.5, -2], color: BONE })),
];

export const TORSOS: Readonly<Record<Dress, readonly ModelBox[]>> = {
  [Dress.tunic]: [
    { from: [-3, 0, -2], to: [3, 10, 2], color: "#66664e" },
    { from: [-3.2, 1, -2.2], to: [3.2, 2.2, 2.2], color: "#2e2820" },
    { from: [-3.2, 8, -2.2], to: [-1, 10.2, 2.2], color: "#575742" },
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
};

export const HELMETS: Readonly<Record<Headgear, readonly ModelBox[]>> = {
  [Headgear.bowl]: [
    { from: [-2.3, 4.6, -2.3], to: [2.3, 6.8, 2.3], color: "#5a5d48" },
    { from: [-2.6, 4, -2.9], to: [2.6, 4.9, 2.6], color: "#6b4b30" },
  ],
  [Headgear.brimmed]: [
    { from: [-2.2, 4.8, -2.2], to: [2.2, 6.6, 2.2], color: "#63604a" },
    { from: [-3.6, 4.4, -3.6], to: [3.6, 5, 3.6], color: "#58563f" },
    { from: [0.6, 5, -2.4], to: [2, 6.2, -2.1], color: "#6b4b30" },
  ],
  [Headgear.crested]: [
    { from: [-2.3, 4.4, -2.4], to: [2.3, 6.7, 2.4], color: "#4c5862" },
    { from: [-0.4, 6.7, -2.6], to: [0.4, 7.6, 2.6], color: "#3e4850" },
    { from: [-2.7, 4, -3.2], to: [2.7, 4.6, 3], color: "#6b4b30" },
  ],
};
