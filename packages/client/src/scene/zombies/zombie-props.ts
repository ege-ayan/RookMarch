import type { ModelBox } from "../solid/box-model.ts";

/** What only one kind of the dead carries or has become. Voxels as those of the bodies, from the joint they hang on. */
export const Prop = {
  belly: "belly",
  bile: "bile",
  siren: "siren",
  sirenLamp: "sirenLamp",
  chute: "chute",
  door: "door",
  yoke: "yoke",
  lantern: "lantern",
  plates: "plates",
  boiler: "boiler",
  embers: "embers",
  gun: "gun",
  greatArm: "greatArm",
} as const;
export type Prop = (typeof Prop)[keyof typeof Prop];

/** Seen by its own light at night. */
export const SHINING_PROPS: ReadonlySet<Prop> = new Set([Prop.bile, Prop.sirenLamp, Prop.lantern, Prop.embers]);

const DROWNED = { skin: "#5f8a86", dark: "#3f6663", weed: "#3c5a2e" } as const;
const BRASS = "#a8883e";
const RED = "#8f2f26";
const SILK = "#c9c6b2";
const OAK = { light: "#7b5a36", dark: "#573d24" } as const;
const IRON = { light: "#6a6a62", dark: "#45463f", rust: "#7c4a2c", black: "#26261f" } as const;
const HIDE = { light: "#7f7c5c", dark: "#5a583f" } as const;

export const PROPS: Readonly<Record<Prop, readonly ModelBox[]>> = {
  [Prop.belly]: [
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
  [Prop.bile]: [
    { from: [-2.6, 0.4, -4.75], to: [2.4, 4.8, -4.35], color: "#ffffff" },
    { from: [-3.7, 2.2, -4.6], to: [-2.9, 3.6, -4.3], color: "#ffffff" },
    { from: [2.9, -0.4, -4.6], to: [3.6, 1.2, -4.3], color: "#ffffff" },
  ],
  [Prop.siren]: [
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
  [Prop.sirenLamp]: [{ from: [-0.9, 15.4, 2.6], to: [0.9, 17, 4.4], color: "#ffffff" }],
  [Prop.chute]: [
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
  [Prop.door]: [
    { from: [-8, -8.5, -9.6], to: [8, 19, -8.4], color: OAK.light },
    ...[-5, -1.7, 1.7, 5].map((x): ModelBox => ({ from: [x, -8.5, -9.75], to: [x + 0.35, 19, -8.3], color: OAK.dark })),
    { from: [-8.1, -4.5, -10], to: [8.1, -2.5, -8.2], color: OAK.dark },
    { from: [-8.1, 13, -10], to: [8.1, 15, -8.2], color: OAK.dark },
    { from: [-8.2, -4.2, -10.2], to: [-3, -2.8, -9.8], color: IRON.black },
    { from: [-8.2, 13.3, -10.2], to: [-3, 14.7, -9.8], color: IRON.black },
    { from: [5.8, 3.6, -10.6], to: [7, 5, -9.6], color: BRASS },
    { from: [-2, 9, -10.1], to: [2, 12, -9.6], color: "#20242a" },
    { from: [-0.3, 9, -10.2], to: [0.3, 12, -9.5], color: OAK.dark },
  ],
  [Prop.yoke]: [
    { from: [-9, 9.2, -1.4], to: [9, 11.6, 1.6], color: OAK.dark },
    { from: [-7, 5.6, -1.6], to: [-6.2, 9.4, 1.8], color: OAK.light },
    { from: [6.2, 5.6, -1.6], to: [7, 9.4, 1.8], color: OAK.light },
    // Horns and a hump of muscle.
    { from: [-3.6, 7.6, -1.8], to: [3.6, 12.2, 3.4], color: HIDE.light },
    { from: [-4.6, 2, -2.6], to: [4.6, 8.4, 2.8], color: HIDE.dark },
    { from: [-9.6, 11.2, -4.4], to: [-8.2, 12.6, 0], color: "#cfc6a4" },
    { from: [8.2, 11.2, -4.4], to: [9.6, 12.6, 0], color: "#cfc6a4" },
    { from: [-9.4, 11.6, -6.6], to: [-8.5, 12.5, -4.4], color: "#e6dfc4" },
    { from: [8.5, 11.6, -6.6], to: [9.4, 12.5, -4.4], color: "#e6dfc4" },
    { from: [-2, 2.6, 2.8], to: [2, 3.4, 5.4], color: IRON.black },
    { from: [-2, 8.8, 2.8], to: [2, 9.6, 5.4], color: IRON.black },
    { from: [-2.1, 3.4, 4.9], to: [-1.6, 8.8, 5.4], color: IRON.black },
    { from: [1.6, 3.4, 4.9], to: [2.1, 8.8, 5.4], color: IRON.black },
  ],
  [Prop.lantern]: [{ from: [-1.5, 3.5, 3], to: [1.5, 8.7, 5], color: "#ffffff" }],
  [Prop.plates]: [
    // The front of a hull, with its slit and what is left of a number.
    { from: [-6, -2, -5.6], to: [6, 9.6, -4.2], color: IRON.light },
    { from: [-6.4, 9.2, -5.2], to: [6.4, 10.6, -2.4], color: IRON.dark },
    { from: [-3.4, 6.4, -5.9], to: [3.4, 7.6, -5.5], color: IRON.black },
    { from: [-5.6, 0, -5.85], to: [-2.2, 4.6, -5.55], color: IRON.rust },
    { from: [2.6, 1, -5.8], to: [3.2, 4.4, -5.55], color: "#cfc6a4" },
    { from: [4, 1, -5.8], to: [4.6, 4.4, -5.55], color: "#cfc6a4" },
    ...[-5.4, -1.8, 1.8, 5].map((x): ModelBox => ({ from: [x, 8.4, -6], to: [x + 0.6, 9, -5.5], color: IRON.black })),
    { from: [-6.4, -2.6, -5.2], to: [6.4, -1.6, -3.4], color: IRON.dark },
    // Links of a track over the shoulders.
    ...[-6.4, 3.4].flatMap((x): ModelBox[] =>
      [-3.6, -1.6, 0.4, 2.4].map((z) => ({ from: [x, 9.8, z], to: [x + 3, 11.4, z + 1.6], color: IRON.black })),
    ),
  ],
  [Prop.boiler]: [
    { from: [-5, -1, 2], to: [5, 11, 5], color: IRON.dark },
    { from: [-4.2, 0, 5], to: [-2.9, 10, 5.8], color: IRON.light },
    { from: [2.9, 0, 5], to: [4.2, 10, 5.8], color: IRON.light },
    { from: [-4.6, 11, 2.6], to: [-2.6, 16, 4.6], color: IRON.black },
    { from: [2.6, 11, 2.6], to: [4.6, 14.6, 4.6], color: IRON.black },
    { from: [-5.2, 4.4, 2.4], to: [5.2, 5.4, 5.2], color: IRON.rust },
    { from: [-4.4, 1.4, -2.8], to: [4.4, 9, 2.4], color: "#4f4138" },
  ],
  [Prop.embers]: [
    { from: [-2.5, 0.8, 4.9], to: [2.5, 1.7, 5.4], color: "#ffffff" },
    { from: [-2.5, 2.6, 4.9], to: [2.5, 3.5, 5.4], color: "#ffffff" },
    { from: [-2.5, 6.2, 4.9], to: [2.5, 7.1, 5.4], color: "#ffffff" },
    { from: [-2.5, 8, 4.9], to: [2.5, 8.9, 5.4], color: "#ffffff" },
    { from: [-4.2, 16, 3], to: [-3, 16.4, 4.2], color: "#ffffff" },
    { from: [-1.8, 3, -3], to: [1.2, 6, -2.7], color: "#ffffff" },
  ],
  /** In place of the right hand. */
  [Prop.gun]: [
    { from: [-2, -6, -2.2], to: [2, 1.6, 2.2], color: IRON.dark },
    { from: [-1.6, -8, -1.8], to: [1.6, -6, 1.8], color: IRON.rust },
    { from: [-1.1, -15, -1.1], to: [1.1, -8, 1.1], color: IRON.light },
    { from: [-1.6, -17, -1.6], to: [1.6, -15, 1.6], color: IRON.black },
    { from: [-0.7, -17.1, -0.7], to: [0.7, -16.6, 0.7], color: "#0d0d0a" },
  ],
  [Prop.greatArm]: [
    { from: [-2.4, -4, -2.4], to: [2.4, 2.6, 2.4], color: HIDE.light },
    { from: [-2.1, -9, -2.1], to: [2.1, -4, 2.1], color: HIDE.dark },
    { from: [-2.6, -12.4, -2.6], to: [2.6, -9, 2.6], color: HIDE.light },
    { from: [-2.7, -7.4, -2.5], to: [0, -5.8, 0], color: "#5c1f1c" },
    { from: [-2.5, -13.6, -2.4], to: [-1.2, -12.4, 1], color: HIDE.dark },
    { from: [-0.6, -13.8, -2.4], to: [0.6, -12.4, 1], color: HIDE.dark },
    { from: [1.2, -13.6, -2.4], to: [2.5, -12.4, 1], color: HIDE.dark },
    // A chain that it has torn from a wall.
    { from: [-2.7, -8.8, -2.7], to: [2.7, -7.8, 2.7], color: IRON.black },
    { from: [2.4, -14.4, 1.6], to: [3.2, -8, 2.4], color: IRON.black },
  ],
};
