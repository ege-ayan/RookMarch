import { Team } from "@rookmarch/shared/team";

import type { ModelBox } from "../solid/box-model.ts";

export const TANK_VOXEL_METRES = 0.1;

/**
 * The parts of a tank that move on their own. The hull is measured from the middle of its underside,
 * the turret from its ring, the gun from its mount and the machine gun from the gunner's shoulder.
 */
export type TankPart = "hull" | "turret" | "gun" | "machineGun";

type Paint = { body: string; dark: string; light: string; mark: string };

const STEEL = "#33363a";
const TRACK = "#2b2a28";
const RUBBER = "#1f1f1f";
const WOOD = "#6b4a2b";
const GLASS = "#1a2226";

const OLIVE: Paint = { body: "#5d6239", dark: "#474c2b", light: "#6d7346", mark: "#e4e2d4" };
const SAND: Paint = { body: "#8d8158", dark: "#5f5a3f", light: "#9d9167", mark: "#1b1b1b" };

const BOTH_SIDES = [-1, 1] as const;

/** A box on each side of the tank, given for the right one. */
function mirrored({ from, to, color }: ModelBox): ModelBox[] {
  return BOTH_SIDES.map((side) => {
    const [one, other] = [from[0] * side, to[0] * side];
    return {
      from: [Math.min(one, other), from[1], from[2]],
      to: [Math.max(one, other), to[1], to[2]],
      color,
    };
  });
}

/** Tracks with a wheel at every place along them. */
function runningGear(wheels: readonly number[], radius: number, paint: Paint): ModelBox[] {
  const shape: ModelBox[] = [
    { from: [9.6, 0, -22], to: [14, 1, 22], color: TRACK },
    { from: [9.6, 8.6, -25], to: [14, 9.6, 25], color: TRACK },
    { from: [9.6, 1, -25], to: [14, 3, -21], color: TRACK },
    { from: [9.6, 1, 21], to: [14, 3, 25], color: TRACK },
    { from: [9.6, 3, -28], to: [14, 8.6, -26], color: TRACK },
    { from: [9.6, 3, 26], to: [14, 8.6, 28], color: TRACK },
    { from: [10.4, 1, -24], to: [12.6, 8.6, 24], color: RUBBER },
    { from: [10.2, 3.4, -27], to: [13.6, 8.2, -22], color: paint.dark },
    { from: [10.2, 3.4, 22], to: [13.6, 8.2, 27], color: paint.dark },
  ];
  const wheelBoxes = wheels.flatMap((z): ModelBox[] => [
    { from: [12, 1, z - radius], to: [13.4, 1 + radius * 2, z + radius], color: paint.dark },
    { from: [13.4, 1 + radius * 0.5, z - radius * 0.5], to: [13.8, 1 + radius * 1.5, z + radius * 0.5], color: STEEL },
  ]);
  return [...shape, ...wheelBoxes].flatMap(mirrored);
}

/** A star as large as six voxels, standing on the right side at `x`. */
function star(x: number, y: number, z: number, color: string): ModelBox[] {
  return [
    { from: [x, y + 1.6, z - 2.6], to: [x + 0.15, y + 2.8, z + 2.6], color },
    { from: [x, y, z - 1.4], to: [x + 0.15, y + 4.6, z + 1.4], color },
    { from: [x, y + 2.8, z - 0.6], to: [x + 0.15, y + 5.4, z + 0.6], color },
  ];
}

/** The black cross with white edges of the German army. */
function cross(x: number, y: number, z: number): ModelBox[] {
  const white = "#e4e2d4";
  return [
    { from: [x, y + 1.5, z - 2.6], to: [x + 0.1, y + 3.7, z + 2.6], color: white },
    { from: [x, y, z - 1.1], to: [x + 0.1, y + 5.2, z + 1.1], color: white },
    { from: [x + 0.1, y + 2, z - 2.6], to: [x + 0.2, y + 3.2, z + 2.6], color: "#1b1b1b" },
    { from: [x + 0.1, y, z - 0.6], to: [x + 0.2, y + 5.2, z + 0.6], color: "#1b1b1b" },
  ];
}

const MACHINE_GUN: readonly ModelBox[] = [
  { from: [-0.5, -2.4, -5], to: [0.5, -1.4, 0.5], color: STEEL },
  { from: [-0.25, -2.1, -11], to: [0.25, -1.6, -5], color: STEEL },
  { from: [0.5, -2.8, -3.6], to: [2.2, -1.4, -1.6], color: "#4d5230" },
  { from: [-0.3, -5, -3], to: [0.3, -2.4, -2.4], color: STEEL },
];

/** The M4: tall, with a sloped front and a rounded turret. */
const SHERMAN: Readonly<Record<TankPart, readonly ModelBox[]>> = {
  hull: [
    ...runningGear([-17, -11, -3.5, 2.5, 10, 16], 2.6, OLIVE),
    { from: [-9.6, 3, -26], to: [9.6, 10, 27], color: OLIVE.dark },
    { from: [-14, 9.8, -21], to: [14, 13, 27], color: OLIVE.body },
    // The front plate, sloped in steps.
    { from: [-14, 9.8, -27], to: [14, 11.2, -21], color: OLIVE.body },
    { from: [-13.6, 11.2, -25], to: [13.6, 13, -20], color: OLIVE.light },
    { from: [-12.6, 13, -22.6], to: [12.6, 15, 26], color: OLIVE.body },
    { from: [-11.6, 15, -20], to: [11.6, 17, 25], color: OLIVE.light },
    { from: [-8, 3, -29], to: [8, 9.8, -26], color: OLIVE.dark },
    // Hatches, vents and what the crew has tied on.
    { from: [3.4, 17, -17], to: [8.4, 17.6, -12.6], color: OLIVE.dark },
    { from: [-8.4, 17, -17], to: [-3.4, 17.6, -12.6], color: OLIVE.dark },
    { from: [4.4, 17.2, -17.6], to: [7.4, 18.2, -16.6], color: GLASS },
    { from: [-8, 17, 14], to: [8, 17.5, 23], color: OLIVE.dark },
    { from: [-10, 14, 26], to: [10, 17, 29], color: WOOD },
    { from: [6, 11.6, -25.6], to: [8, 13.4, -24.6], color: STEEL },
    { from: [6.6, 12.2, -29], to: [7.3, 12.9, -25], color: STEEL },
    ...star(14, 9.6, 6, OLIVE.mark).flatMap(mirrored),
  ],
  turret: [
    { from: [-9, 0, -9], to: [9, 7, 9], color: OLIVE.body },
    { from: [-7.4, 0, -11.6], to: [7.4, 6.6, -9], color: OLIVE.body },
    { from: [-7.4, 0.8, 9], to: [7.4, 6.6, 14], color: OLIVE.body },
    { from: [-7.6, 7, -7.6], to: [7.6, 8.2, 8], color: OLIVE.light },
    { from: [-10.4, 1, -6], to: [10.4, 6, 6], color: OLIVE.body },
    { from: [0, 8.2, 0], to: [7, 9.2, 7], color: OLIVE.dark },
    { from: [-6, 8.2, -4], to: [-2, 8.8, 1], color: OLIVE.dark },
    { from: [-7, 8.2, 9.6], to: [-6.7, 24, 9.9], color: STEEL },
    ...star(10.4, 0.6, 0, OLIVE.mark).flatMap(mirrored),
  ],
  gun: [
    { from: [-5, -2.6, -4], to: [5, 2.8, -1.6], color: OLIVE.dark },
    { from: [-1.9, -1.7, -7], to: [1.9, 1.7, -4], color: OLIVE.body },
    { from: [-1, -1, -26], to: [1, 1, -7], color: OLIVE.dark },
    { from: [-1.2, -1.2, -29], to: [1.2, 1.2, -26], color: STEEL },
  ],
  machineGun: MACHINE_GUN,
};

/** The Panzer IV: boxy, with skirts on its turret and a long gun with a muzzle brake. */
const PANZER: Readonly<Record<TankPart, readonly ModelBox[]>> = {
  hull: [
    ...runningGear([-18, -13, -8, -3, 2, 7, 12, 17], 2, SAND),
    { from: [-9.6, 3, -27], to: [9.6, 10, 27], color: SAND.dark },
    { from: [-14, 9.8, -28], to: [14, 10.8, 28], color: SAND.body },
    { from: [-13, 10.8, -17], to: [13, 16, 19], color: SAND.body },
    { from: [-12.6, 16, -16.6], to: [12.6, 17, 19], color: SAND.light },
    { from: [-9.6, 10.6, -26], to: [9.6, 12.4, -17], color: SAND.light },
    { from: [-12, 10.8, 19], to: [12, 15.6, 28], color: SAND.dark },
    // Spare track links on the bow, visors and the bow machine gun.
    { from: [-8, 6, -28.4], to: [8, 9, -27], color: TRACK },
    { from: [-9.4, 13, -17.5], to: [-4.4, 14.6, -17], color: GLASS },
    { from: [5, 12.4, -18.4], to: [8, 15, -17], color: SAND.dark },
    { from: [6.2, 13.3, -22], to: [6.9, 14, -18], color: STEEL },
    { from: [-8, 15.6, 20], to: [8, 16, 27], color: STEEL },
    { from: [-9, 12, 28], to: [9, 14.6, 30], color: STEEL },
    // Green stripes over the sand.
    { from: [-13.1, 11, -10], to: [13.1, 16.1, -6], color: "#5d6a3f" },
    { from: [-13.1, 11, 6], to: [13.1, 16.1, 9.6], color: "#5d6a3f" },
    ...cross(13, 11, -2).flatMap(mirrored),
  ],
  turret: [
    { from: [-8.4, 0, -10], to: [8.4, 7, 8], color: SAND.body },
    { from: [-7, 1, 8], to: [7, 6.4, 13.6], color: SAND.dark },
    { from: [-7.6, 7, -9], to: [7.6, 7.8, 7.6], color: SAND.light },
    ...mirrored({ from: [10, 0.4, -7], to: [10.6, 7.4, 12], color: SAND.body }),
    ...mirrored({ from: [10.05, 0.3, 1], to: [10.7, 7.5, 4.6], color: "#5d6a3f" }),
    { from: [-10, 0.4, 13.6], to: [10, 7.4, 14.2], color: SAND.body },
    { from: [0, 7.8, 0.5], to: [7, 9.4, 7.5], color: SAND.dark },
    { from: [-7.4, 2.6, -10.3], to: [-5.4, 4, -10], color: GLASS },
    ...cross(10.6, 1, -3).flatMap(mirrored),
  ],
  gun: [
    { from: [-4.6, -2.6, -3.4], to: [4.6, 3, -1], color: SAND.dark },
    { from: [-1.6, -1.6, -8], to: [1.6, 1.6, -3.4], color: SAND.body },
    { from: [-0.9, -0.9, -27], to: [0.9, 0.9, -8], color: SAND.dark },
    { from: [-1.6, -1.1, -29], to: [1.6, 1.1, -27.4], color: STEEL },
  ],
  machineGun: MACHINE_GUN,
};

export const TANK_MODELS: Readonly<Record<Team, Readonly<Record<TankPart, readonly ModelBox[]>>>> = {
  [Team.allies]: SHERMAN,
  [Team.axis]: PANZER,
};
