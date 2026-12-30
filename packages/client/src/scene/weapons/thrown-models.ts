import { type ThrownWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";
import { Team } from "@rookmarch/shared/team";

import type { ModelBox } from "../solid/box-model.ts";

const STEEL = "#8b8a7c";
const BRASS = "#c09a48";

/** Where the hand closes around something round, in the same voxels. */
const GRIP_Z = -1.3;

/** Something round that stands upright: three boxes through each other, so that its corners are cut. */
function drum(radius: number, [low, high]: readonly [number, number], color: string): ModelBox[] {
  const [most, middle, least] = [radius, radius * 0.8, radius * 0.45];
  return (
    [
      [most, least],
      [middle, middle],
      [least, most],
    ] as const
  ).map(([x, z]) => ({ from: [-x, low, GRIP_Z - z], to: [x, high, GRIP_Z + z], color }));
}

/** The lever along the side of a grenade, and the ring of its pin. */
function leverAndRing(top: number, bottom: number, radius: number): ModelBox[] {
  return [
    { from: [0, top - 0.5, GRIP_Z - 0.45], to: [radius + 0.5, top, GRIP_Z + 0.45], color: STEEL },
    { from: [radius + 0.1, bottom, GRIP_Z - 0.45], to: [radius + 0.5, top, GRIP_Z + 0.45], color: STEEL },
    { from: [-1.5, top - 1.1, GRIP_Z - 0.15], to: [-0.5, top - 0.8, GRIP_Z + 0.15], color: BRASS },
    { from: [-2.7, top - 1.1, GRIP_Z - 0.15], to: [-2.4, top + 0.4, GRIP_Z + 0.15], color: BRASS },
    { from: [-1.5, top - 1.1, GRIP_Z - 0.15], to: [-1.2, top + 0.4, GRIP_Z + 0.15], color: BRASS },
    { from: [-2.7, top + 0.1, GRIP_Z - 0.15], to: [-1.2, top + 0.4, GRIP_Z + 0.15], color: BRASS },
    { from: [-2.7, top - 1.1, GRIP_Z - 0.15], to: [-1.2, top - 0.8, GRIP_Z + 0.15], color: BRASS },
  ];
}

/** Rows of iron with grooves between them, along which it bursts. */
const PINEAPPLE: readonly ModelBox[] = [
  ...drum(1.5, [0.2, 5], "#33381f"),
  ...[
    { radius: 1.45, low: 0 },
    { radius: 1.95, low: 1.05 },
    { radius: 2.05, low: 2.1 },
    { radius: 1.95, low: 3.15 },
    { radius: 1.5, low: 4.2 },
  ].flatMap(({ radius, low }) => drum(radius, [low, low + 0.85], "#59613a")),
  ...drum(0.8, [5, 6.4], STEEL),
  ...leverAndRing(6.6, 2, 2),
];

const STICK: readonly ModelBox[] = [
  ...drum(0.75, [-5, 7], "#8a6238"),
  ...drum(0.95, [-5.6, -4.4], STEEL),
  ...drum(1.1, [6.2, 7.2], STEEL),
  ...drum(1.9, [7, 12], "#4a4f45"),
  ...drum(2, [7.6, 8], "#33372f"),
  ...drum(2, [11.2, 11.6], "#33372f"),
];

const SMOKE_CAN: readonly ModelBox[] = [
  ...drum(1.7, [0, 6], "#7e8478"),
  ...drum(1.8, [0, 0.4], STEEL),
  ...drum(1.8, [5.6, 6], STEEL),
  ...drum(1.76, [2.6, 4], "#e2dcc6"),
  ...drum(0.7, [6, 7.2], STEEL),
  ...leverAndRing(7.4, 2.6, 1.8),
];

const BOTTLE_GREEN = "#4f6b3c";

/** A bottle that somebody has emptied first, with a rag that burns. */
const MOLOTOV: readonly ModelBox[] = [
  ...drum(1.7, [-3, 3.4], BOTTLE_GREEN),
  ...drum(1.3, [3.4, 4.4], BOTTLE_GREEN),
  ...drum(1.76, [-1.4, 1.8], "#d8cba4"),
  ...drum(1.78, [-0.2, 0.4], "#a5452f"),
  ...drum(0.7, [4.4, 7.2], BOTTLE_GREEN),
  ...drum(0.85, [6.8, 7.3], "#7b9560"),
  { from: [-0.5, 7.2, GRIP_Z - 0.5], to: [0.5, 8.8, GRIP_Z + 0.5], color: "#cbbf9c" },
  { from: [0.3, 6, GRIP_Z - 0.4], to: [1.2, 8.4, GRIP_Z + 0.4], color: "#cbbf9c" },
  { from: [-0.6, 8.6, GRIP_Z - 0.6], to: [0.7, 10, GRIP_Z + 0.6], color: "#ff8a2a" },
  { from: [-0.3, 10, GRIP_Z - 0.3], to: [0.4, 11.2, GRIP_Z + 0.3], color: "#ffd257" },
];

/** Two bells and a hammer, and three sticks of something beneath. */
const ALARM_CLOCK: readonly ModelBox[] = [
  { from: [-2.6, 0, -2.6], to: [2.6, 5.4, -0.2], color: "#b23a2c" },
  { from: [-2, 0.6, -2.9], to: [2, 4.8, -2.6], color: "#efe8d2" },
  { from: [-0.2, 2.6, -3.05], to: [0.2, 4.4, -2.9], color: "#1d1f1c" },
  { from: [-0.2, 2.5, -3.05], to: [1.5, 2.9, -2.9], color: "#1d1f1c" },
  { from: [-2.6, 5.6, -2.2], to: [-0.6, 7, -0.6], color: "#c09a48" },
  { from: [0.6, 5.6, -2.2], to: [2.6, 7, -0.6], color: "#c09a48" },
  { from: [-0.3, 5.4, -1.7], to: [0.3, 7.6, -1.1], color: STEEL },
  ...[-1.8, 0, 1.8].map((x): ModelBox => ({ from: [x - 0.8, -1.4, -3.4], to: [x + 0.8, 0, 1.6], color: "#a8653a" })),
];

/** A glass ball on a wooden foot, with a hotel in it that is always open. */
const SNOW_GLOBE: readonly ModelBox[] = [
  ...drum(2.6, [-1.4, 0.4], "#5d3a24"),
  ...drum(2.7, [-0.4, 0], BRASS),
  { from: [-2.1, 0.4, -2.1], to: [2.1, 1, 2.1], color: "#eef6fa" },
  { from: [-1.2, 1, -0.6], to: [1.2, 2.6, 0.6], color: "#a8653a" },
  { from: [-1.4, 2.6, -0.8], to: [1.4, 3.1, 0.8], color: "#eef6fa" },
  { from: [-0.4, 3.1, -0.4], to: [0.4, 4.1, 0.4], color: "#8f4a2a" },
  // The glass is only its edges, or nobody would see the hotel.
  ...[-2.3, 1.9].flatMap((x) =>
    [-2.3, 1.9].map((z): ModelBox => ({ from: [x, 0.4, z], to: [x + 0.4, 4.4, z + 0.4], color: "#bfe6f4" })),
  ),
  { from: [-2.1, 4.4, -2.1], to: [2.1, 5, 2.1], color: "#bfe6f4" },
  { from: [-1.7, 3.6, 0.8], to: [-1.3, 4, 1.2], color: "#ffffff" },
  { from: [1.1, 2.9, -1.6], to: [1.5, 3.3, -1.2], color: "#ffffff" },
];

/** Like the can of smoke, but its band has the colour that comes out of it. */
const SIGNAL_CAN: readonly ModelBox[] = [
  ...drum(1.7, [0, 6], "#6a6f64"),
  ...drum(1.8, [0, 0.4], STEEL),
  ...drum(1.8, [5.6, 6], STEEL),
  ...drum(1.76, [1.6, 4.4], "#d8662c"),
  ...drum(0.7, [6, 7.2], STEEL),
  ...leverAndRing(7.4, 2.6, 1.8),
];

/** A pot with three prongs on top. */
const MINE: readonly ModelBox[] = [
  ...drum(3.1, [0, 6], "#5b6157"),
  ...drum(3.25, [4.4, 5.2], "#42473f"),
  ...drum(3.25, [0, 0.5], "#42473f"),
  ...drum(0.8, [6, 7.6], STEEL),
  ...[-1.4, 0, 1.4].map(
    (x): ModelBox => ({ from: [x - 0.2, 7.4, GRIP_Z - 0.2], to: [x + 0.2, 9.6, GRIP_Z + 0.2], color: STEEL }),
  ),
];

const SANDBAG: readonly ModelBox[] = [
  { from: [-4.8, -1.4, -8.4], to: [4.8, 2.4, 6.4], color: "#a8956a" },
  { from: [-4, -2.2, -9], to: [4, 3.2, 7], color: "#b5a276" },
  { from: [-2.8, -2.6, -7.4], to: [2.8, 3.7, 5.4], color: "#bcaa80" },
  { from: [-1.7, -1.2, 7], to: [1.7, 2, 7.8], color: "#6d5f40" },
  { from: [-2.6, -1.6, 7.8], to: [2.6, 2.4, 9.4], color: "#a8956a" },
  { from: [-0.2, 3.6, -7], to: [0.2, 3.9, 5], color: "#8a7a55" },
];

/** A spanner, held at its lower end. */
const SPANNER: readonly ModelBox[] = [
  { from: [-0.8, -4, -1.8], to: [0.8, 11, -0.8], color: STEEL },
  { from: [-2.4, 11, -2], to: [2.4, 13.4, -0.6], color: STEEL },
  { from: [-2.4, 13.4, -2], to: [-0.9, 16, -0.6], color: STEEL },
  { from: [0.9, 13.4, -2], to: [2.4, 16, -0.6], color: STEEL },
  { from: [-1, -4.2, -2], to: [1, 1, -0.6], color: "#5a3a22" },
];

/** Carried by its handle, so it hangs below the hand. */
const CASE = { [Team.allies]: "#5d6339", [Team.axis]: "#565b58", [Team.comintern]: "#4b5a37" } as const;

const LINEN = "#ded8c4";
const BOTTLE_BROWN = "#7a4a22";

/** A case that stands open, with bandages and bottles in it, in the same voxels. */
export function medicineCrateModel(team: Team): ModelBox[] {
  const color = CASE[team];
  return [
    { from: [-13, 0, -8], to: [13, 9, 8], color },
    { from: [-13, 9, 8], to: [13, 22, 9.4], color },
    { from: [-13.1, 3, -8.1], to: [13.1, 5, 8.1], color: LINEN },
    { from: [-10, 11, 7.8], to: [10, 20, 8], color: LINEN },
    { from: [-11.6, 9, -6.6], to: [11.6, 9.4, 6.6], color: "#3a2f1e" },
    ...[-8, -3, 2].map((x): ModelBox => ({ from: [x - 1.8, 9, -5], to: [x + 1.8, 12.4, 5], color: LINEN })),
    ...[-3.6, 0, 3.6].flatMap((z): ModelBox[] => [
      { from: [6.4, 9, z - 1.3], to: [9, 13, z + 1.3], color: BOTTLE_BROWN },
      { from: [7.1, 13, z - 0.6], to: [8.3, 14.4, z + 0.6], color: LINEN },
    ]),
  ];
}

/** All that is to be seen of a mine that somebody has dug in, in the same voxels. */
export function laidMineModel(team: Team): ModelBox[] {
  return [
    { from: [-6, 0, -6], to: [6, 1.4, 6], color: "#5a4a34" },
    { from: [-3.4, 1.4, -3.4], to: [3.4, 3, 3.4], color: CASE[team] },
    { from: [-0.7, 3, -0.7], to: [0.7, 4.4, 0.7], color: STEEL },
    ...[-2, 0, 2].map((x): ModelBox => ({ from: [x - 0.25, 4, -0.25], to: [x + 0.25, 7, 0.25], color: STEEL })),
  ];
}

/** An open box of ammunition that stands on the ground, in voxels of 2 cm from the middle of its floor. */
export function crateModel(team: Team): ModelBox[] {
  const color = CASE[team];
  return [
    { from: [-14, 0, -9], to: [14, 1.4, 9], color },
    { from: [-14, 1.4, -9], to: [14, 13, -7.6], color },
    { from: [-14, 1.4, 7.6], to: [14, 13, 9], color },
    { from: [-14, 1.4, -7.6], to: [-12.6, 13, 7.6], color },
    { from: [12.6, 1.4, -7.6], to: [14, 13, 7.6], color },
    // The lid leans back, and the box is full to the brim.
    { from: [-14, 12, 9], to: [14, 26, 10.4], color },
    { from: [-9, 16, 8.8], to: [9, 21, 9], color: "#e2dcc6" },
    { from: [-12.6, 1.4, -7.6], to: [12.6, 9.6, 7.6], color: "#3a2f1e" },
    ...[-9.6, -4.8, 0, 4.8, 9.6].flatMap((x): ModelBox[] =>
      [-4, 0.6, 5].map((z) => ({ from: [x - 1.5, 9.6, z - 1.5], to: [x + 1.5, 12, z + 1.5], color: BRASS })),
    ),
  ];
}

/** What is in the hand of someone who is about to throw. */
export function thrownModel(weapon: ThrownWeapon, team: Team): readonly ModelBox[] {
  switch (weapon) {
    case Weapon.grenade:
      return team === Team.axis ? STICK : PINEAPPLE;
    case Weapon.smokeGrenade:
      return SMOKE_CAN;
    case Weapon.molotov:
      return MOLOTOV;
    case Weapon.alarmClock:
      return ALARM_CLOCK;
    case Weapon.snowGlobe:
      return SNOW_GLOBE;
    case Weapon.ammoBox:
      return [
        { from: [-3.4, -1, -8], to: [3.4, 8, 5], color: CASE[team] },
        { from: [-3.5, 6, -8.1], to: [3.5, 7, 5.1], color: "#33372f" },
        { from: [-3.5, 2, -4.5], to: [3.5, 4.4, 1.5], color: "#e2dcc6" },
        { from: [-0.6, 8, -4], to: [0.6, 9.4, 1], color: STEEL },
      ];
    case Weapon.medicineBox:
      return [
        { from: [-3.4, -1, -8], to: [3.4, 8, 5], color: CASE[team] },
        { from: [-3.5, 2, -8.1], to: [3.5, 5.4, 5.1], color: LINEN },
        { from: [-0.6, 8, -4], to: [0.6, 9.4, 1], color: STEEL },
      ];
    case Weapon.repairKit:
      return SPANNER;
    case Weapon.sandbags:
      return SANDBAG;
    case Weapon.signalSmoke:
      return SIGNAL_CAN;
    case Weapon.bouncingMine:
      return MINE;
  }
}
