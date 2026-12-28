import { Team } from "@rookmarch/shared/team";
import { GunKind } from "@rookmarch/shared/vehicles/fixed-gun";

import type { ModelBox, Solid } from "../solid/box-model.ts";
import type { Model, VehicleModels } from "../solid/fleet.ts";
import { mirrored } from "../solid/mirrored.ts";

export const GUN_VOXEL_METRES = 0.1;

/**
 * The parts of a gun that stands on the ground. The base is measured from the ground. The mount turns about the point that
 * the barrel tilts about, and both are measured from there.
 */
export type GunPart = "base" | "mount" | "barrel";

const STEEL = "#3a3d40";
const BRASS = "#a5813a";

/** A light gun against aircraft, on a cross. */
function flakIn(body: string, dark: string): Model<GunPart> {
  return {
    base: [
      { from: [-14, 0, -1.4], to: [14, 1.4, 1.4], color: dark },
      { from: [-1.4, 0, -14], to: [1.4, 1.4, 14], color: dark },
      { from: [-4.5, 0, -4.5], to: [4.5, 2.4, 4.5], color: body },
      { from: [-2, 2.4, -2], to: [2, 7, 2], color: dark },
      ...mirrored({ from: [12.4, 0, -2.4], to: [15, 2, 2.4], color: body }),
      { from: [-2.4, 0, -15], to: [2.4, 2, -12.4], color: body },
      { from: [-2.4, 0, 12.4], to: [2.4, 2, 15], color: body },
    ],
    mount: [
      { from: [-4.4, -7, -3.4], to: [4.4, -5.4, 3.4], color: body },
      ...mirrored({ from: [2.8, -5.4, -1.8], to: [3.8, 1, 1.8], color: body }),
      // The shield, with a gap for the barrel.
      ...mirrored({ from: [2, -6, -5.4], to: [10, 1.4, -4.8], color: body }),
      ...mirrored({ from: [10, -5, -5], to: [12, 0, -4.4], color: dark }),
      { from: [-2, -6, -5.4], to: [2, -2.4, -4.8], color: body },
      // Hand wheels.
      ...mirrored({ from: [3.8, -3, 2], to: [4.6, 0, 5], color: STEEL }),
    ],
    barrel: [
      { from: [-1.6, -1.7, -4], to: [1.6, 1.5, 5], color: dark },
      { from: [-0.9, -0.9, -16], to: [0.9, 0.9, -4], color: STEEL },
      { from: [-0.6, -0.6, -27], to: [0.6, 0.6, -16], color: STEEL },
      { from: [-1, -1, -29.6], to: [1, 1, -27], color: STEEL },
      // The rounds lie beside the barrel, out of the way of its sight.
      { from: [-4.6, -1, -1.4], to: [-1.6, 0.4, 2.6], color: BRASS },
      // The ring of its sight.
      { from: [-1.3, 3, -7], to: [1.3, 3.3, -6.8], color: STEEL },
      { from: [-0.15, 1, -7], to: [0.15, 3, -6.8], color: STEEL },
    ],
  };
}

/** A gun of 88 millimetres, longer than a tank, on a cross with its outriggers down. */
function heavyIn(body: string, dark: string): Model<GunPart> {
  return {
    base: [
      { from: [-24, 0, -1.8], to: [24, 2.2, 1.8], color: dark },
      { from: [-1.8, 0, -26], to: [1.8, 2.2, 26], color: dark },
      ...mirrored({ from: [21, 0, -3], to: [25, 1, 3], color: body }),
      { from: [-3, 0, -27], to: [3, 1, -23], color: body },
      { from: [-3, 0, 23], to: [3, 1, 27], color: body },
      { from: [-5, 0, -5], to: [5, 3.4, 5], color: body },
      { from: [-3, 3.4, -3], to: [3, 9, 3], color: dark },
    ],
    mount: [
      { from: [-5, -6, -5], to: [5, -4.4, 6], color: body },
      ...mirrored({ from: [3.2, -4.4, -3], to: [4.6, 2, 3], color: body }),
      // The shield, bent back at its sides.
      ...mirrored({ from: [2.4, -8, -8], to: [12, 5, -7.2], color: body }),
      ...mirrored({ from: [12, -7, -7.6], to: [15, 3.6, -5.6], color: dark }),
      { from: [-2.4, -8, -8], to: [2.4, -3, -7.2], color: body },
      { from: [-2.4, 3.4, -8], to: [2.4, 5, -7.2], color: body },
      ...mirrored({ from: [4.6, -3, 2], to: [5.4, 1, 6], color: STEEL }),
      // Rounds are stacked beside it.
      ...[8, 10, 12].map((x): ModelBox => ({ from: [x, -15, 4], to: [x + 1.2, -13.6, 14], color: BRASS })),
    ],
    barrel: [
      { from: [-2.4, -2.4, -2], to: [2.4, 2.2, 9], color: dark },
      { from: [-1.6, -3.6, -20], to: [1.6, -1.6, 4], color: body },
      { from: [-1.6, 1.8, -14], to: [1.6, 3.2, 2], color: body },
      { from: [-1.4, -1.4, -30], to: [1.4, 1.4, -2], color: body },
      { from: [-1, -1, -52], to: [1, 1, -30], color: body },
      { from: [-1.4, -1.4, -55], to: [1.4, 1.4, -52], color: dark },
    ],
  };
}

const LEG_STEPS = 8;
const LEG_TOP = 9;

/** A slanting leg out of small steps, from its foot on the ground to where it meets the others. Both as x and z. */
function legIn(color: string, foot: readonly [number, number], top: readonly [number, number]): ModelBox[] {
  const step = LEG_TOP / LEG_STEPS;
  return Array.from({ length: LEG_STEPS }, (_, index) => {
    const share = index / (LEG_STEPS - 1);
    const [x, z] = [foot[0] + (top[0] - foot[0]) * share, foot[1] + (top[1] - foot[1]) * share];
    const half = index === 0 ? 1 : 0.55;
    return { from: [x - half, index * step, z - half], to: [x + half, (index + 1) * step, z + half], color };
  });
}

/** A machine gun on three legs behind its sandbags. */
function nestGunIn(legs: string, box: string, barrel: readonly Solid[]): Model<GunPart> {
  return {
    base: [
      ...legIn(legs, [0, -8.4], [0, -1]),
      ...legIn(legs, [5.4, 7.6], [0.8, 1]).flatMap(mirrored),
      { from: [-1.4, 8.6, -1.6], to: [1.4, 9.6, 1.6], color: legs },
      { from: [6, 0, -3], to: [10, 3.4, 1], color: box },
    ],
    mount: [
      { from: [-1.6, -3, -2], to: [1.6, -1.8, 2.4], color: legs },
      { from: [-4.4, -2.6, -2], to: [-1.4, 0.4, 2], color: box },
      { from: [-1.6, -0.8, -1], to: [-0.7, 0, 1], color: BRASS },
    ],
    barrel,
  };
}

const BROWNING: readonly ModelBox[] = [
  { from: [-0.8, -1.8, -2.4], to: [0.8, 0.6, 4.6], color: STEEL },
  // Its barrel lies in a jacket with holes.
  { from: [-0.7, -1.3, -10], to: [0.7, 0.1, -2.4], color: "#4b4f52" },
  { from: [-0.3, -0.9, -12.6], to: [0.3, -0.3, -10], color: STEEL },
  { from: [-0.3, -2, 4.6], to: [0.3, -0.2, 6], color: "#5b3d22" },
  { from: [-0.2, 0.6, -2], to: [0.2, 1.3, -1.7], color: STEEL },
];

const MG_42: readonly ModelBox[] = [
  { from: [-0.7, -1.4, -2.4], to: [0.7, 0.5, 4], color: STEEL },
  { from: [-0.6, -1.2, -11], to: [0.6, 0.2, -2.4], color: "#52565a" },
  { from: [-0.8, -1.1, -12.8], to: [0.8, 0.1, -11], color: STEEL },
  { from: [-0.6, -1.6, 4], to: [0.6, 0.2, 7.6], color: "#4a3620" },
  { from: [-0.2, 0.5, -3], to: [0.2, 1.2, -2.7], color: STEEL },
];

/** The Maxim: its barrel boils in a jacket of water. */
const MAXIM: readonly Solid[] = [
  { from: [-0.8, -1.8, -2.4], to: [0.8, 0.6, 4.4], color: STEEL },
  { from: [-1.2, -1.7, -11.4], to: [1.2, 0.3, -2.4], color: "#4c5a3a" },
  { from: [-0.8, -2, -11.2], to: [0.8, 0.6, -2.6], color: "#4c5a3a" },
  { from: [-0.4, -1.1, -13.4], to: [0.4, -0.3, -11.4], color: STEEL },
  ...mirrored({ from: [0.4, -1.4, 4.4], to: [0.9, 0.2, 6], color: "#5b3d22" }),
  { from: [-0.2, 0.6, -2], to: [0.2, 1.3, -1.7], color: STEEL },
];

export const GUN_MODELS: VehicleModels<GunKind, Model<GunPart>> = {
  [GunKind.flak]: {
    [Team.allies]: flakIn("#5d6239", "#474c2b"),
    [Team.axis]: flakIn("#6b706a", "#4a4f4c"),
    [Team.comintern]: flakIn("#4c5d39", "#38452b"),
  },
  [GunKind.machineGun]: {
    [Team.allies]: nestGunIn("#474c2b", "#5d6239", BROWNING),
    [Team.axis]: nestGunIn("#4a4f4c", "#6b706a", MG_42),
    [Team.comintern]: nestGunIn("#38452b", "#4c5d39", MAXIM),
  },
  [GunKind.heavy]: {
    [Team.allies]: heavyIn("#5d6239", "#474c2b"),
    [Team.axis]: heavyIn("#a8935f", "#7d6c45"),
    [Team.comintern]: heavyIn("#4c5d39", "#38452b"),
  },
};
