import type { ModelBox } from "../solid/box-model.ts";
import { ironSights, SIGHT_HEIGHT } from "./sights.ts";
import { type WeaponBox, WeaponPart } from "./weapon-part.ts";

const STEEL = "#33363a";
const BRIGHT_STEEL = "#8a9098";

/** What tells one rifle from another: its woods, how far its stock and its bare barrel reach ahead, and its bolt. */
type Shape = { wood: string; darkWood: string; stockAhead: number; muzzleAhead: number; handle: ModelBox };

const BENT_HANDLE: ModelBox = { from: [1.6, -0.9, -0.7], to: [2.4, 0.9, 0.3], color: BRIGHT_STEEL };
const STRAIGHT_HANDLE: ModelBox = { from: [1.6, 0.6, -0.6], to: [2.8, 1.4, 0.2], color: BRIGHT_STEEL };

/** A rifle that is loaded by hand for every shot. Measured from its grip, in voxels of 2 cm. */
function boltAction({ wood, darkWood, stockAhead, muzzleAhead, handle }: Shape): WeaponBox[] {
  return [
    // Stock, from the shoulder to the grip.
    { from: [-1, -6.3, 12], to: [1, -0.7, 21], color: wood },
    { from: [-1.05, -6.4, 21], to: [1.05, -0.6, 21.6], color: STEEL },
    { from: [-1, -4.8, 5], to: [1, -0.6, 12], color: wood },
    { from: [-0.9, -3.4, 0], to: [0.9, -0.2, 5], color: darkWood },
    // Receiver and magazine floor.
    { from: [-1.1, -2.2, -13], to: [1.1, 0.4, 0], color: wood },
    { from: [-0.75, 0.4, -11], to: [0.75, 1.7, 3], color: STEEL },
    { from: [-0.7, -2.9, -11], to: [0.7, -2.2, -5], color: STEEL },
    { from: [-0.3, -3.7, -4], to: [0.3, -3.2, 1], color: STEEL },
    // The bolt.
    { from: [-0.5, 0.6, -9], to: [0.5, 1.5, 0.2], color: BRIGHT_STEEL, part: WeaponPart.bolt },
    { from: [0.4, 0.7, -0.6], to: [2, 1.3, 0.2], color: BRIGHT_STEEL, part: WeaponPart.bolt },
    { ...handle, part: WeaponPart.bolt },
    // Forestock with its two bands, and the barrel.
    { from: [-1.05, -1.6, -stockAhead], to: [1.05, 0.4, -13], color: wood },
    { from: [-0.85, 0.4, -stockAhead], to: [0.85, 1.4, -14], color: darkWood },
    { from: [-1.15, -1.7, -26], to: [1.15, 1.5, -25], color: STEEL },
    { from: [-1.15, -1.7, -stockAhead - 0.6], to: [1.15, 1.5, -stockAhead + 0.6], color: STEEL },
    { from: [-0.45, 0.2, -muzzleAhead], to: [0.45, 1.1, -stockAhead], color: STEEL },
  ];
}

/** A telescope on two rings. The eye looks along its middle, so it is raised over the iron sights. */
const TELESCOPE: readonly WeaponBox[] = [
  { from: [-0.7, 1.7, -8.4], to: [0.7, SIGHT_HEIGHT - 0.9, -7.4], color: STEEL },
  { from: [-0.7, 1.7, -0.6], to: [0.7, SIGHT_HEIGHT - 0.9, 0.4], color: STEEL },
  { from: [-0.8, SIGHT_HEIGHT - 0.8, -11], to: [0.8, SIGHT_HEIGHT + 0.8, 3], color: "#22252a" },
  { from: [-1.15, SIGHT_HEIGHT - 1.15, -14], to: [1.15, SIGHT_HEIGHT + 1.15, -11], color: "#22252a" },
  { from: [-0.9, SIGHT_HEIGHT - 0.9, -14.1], to: [0.9, SIGHT_HEIGHT + 0.9, -13.9], color: "#6f8fa6" },
  { from: [-1, SIGHT_HEIGHT - 1, 3], to: [1, SIGHT_HEIGHT + 1, 5], color: "#22252a" },
  { from: [-0.4, SIGHT_HEIGHT + 0.8, -5], to: [0.4, SIGHT_HEIGHT + 1.4, -4], color: STEEL },
];

const SPRINGFIELD = boltAction({
  wood: "#74502c",
  darkWood: "#5f4022",
  stockAhead: 36,
  muzzleAhead: 42,
  handle: BENT_HANDLE,
});
const KAR98K = boltAction({
  wood: "#7b4c26",
  darkWood: "#5d381c",
  stockAhead: 34,
  muzzleAhead: 42,
  handle: BENT_HANDLE,
});

/** The longest of them, with a magazine that shows below the stock. A telescope leaves no room for a straight bolt. */
function mosin(handle: ModelBox): WeaponBox[] {
  return [
    ...boltAction({ wood: "#94602f", darkWood: "#7a4a22", stockAhead: 38, muzzleAhead: 46, handle }),
    { from: [-0.6, -4.4, -9.6], to: [0.6, -2.2, -4.6], color: STEEL },
  ];
}

export const SPRINGFIELD_MODEL: readonly WeaponBox[] = [...SPRINGFIELD, ...ironSights(-41, -9)];
export const KAR98K_MODEL: readonly WeaponBox[] = [...KAR98K, ...ironSights(-41, -13)];
export const SCOPED_SPRINGFIELD_MODEL: readonly WeaponBox[] = [...SPRINGFIELD, ...TELESCOPE];
export const SCOPED_KAR98K_MODEL: readonly WeaponBox[] = [...KAR98K, ...TELESCOPE];
export const MOSIN_MODEL: readonly WeaponBox[] = [...mosin(STRAIGHT_HANDLE), ...ironSights(-45, -13)];
export const SCOPED_MOSIN_MODEL: readonly WeaponBox[] = [...mosin(BENT_HANDLE), ...TELESCOPE];
