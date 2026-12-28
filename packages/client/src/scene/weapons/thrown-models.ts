import { type ThrownWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";
import { Team } from "@rookmarch/shared/team";

import type { ModelBox } from "../solid/box-model.ts";

const STEEL = "#8b8a7c";

const PINEAPPLE: readonly ModelBox[] = [
  { from: [-1.7, 0.6, -3], to: [1.7, 4.6, 0.4], color: "#4c5230" },
  { from: [-0.8, 4.6, -2.1], to: [0.8, 5.6, -0.5], color: STEEL },
  { from: [0.8, 2.4, -1.8], to: [2.2, 5.4, -0.8], color: STEEL },
];

const STICK: readonly ModelBox[] = [
  { from: [-0.7, -5, -2], to: [0.7, 7, -0.6], color: "#8a6238" },
  { from: [-1.8, 7, -3.1], to: [1.8, 12, 0.5], color: "#4a4f45" },
  { from: [-1.9, 7, -3.2], to: [1.9, 7.7, 0.6], color: "#33372f" },
];

const SMOKE_CAN: readonly ModelBox[] = [
  { from: [-1.6, 0, -2.9], to: [1.6, 6, 0.3], color: "#7e8478" },
  { from: [-1.65, 3.2, -2.95], to: [1.65, 4.2, 0.35], color: "#e2dcc6" },
  { from: [-0.7, 6, -2], to: [0.7, 7, -0.6], color: STEEL },
  { from: [0.7, 3, -1.7], to: [2, 6.8, -0.9], color: STEEL },
];

/** A bottle that somebody has emptied first, with a rag that burns. */
const MOLOTOV: readonly ModelBox[] = [
  { from: [-1.7, -3, -3], to: [1.7, 4, 0.4], color: "#4f6b3c" },
  { from: [-1.75, -1, -3.05], to: [1.75, 2, 0.45], color: "#d8cba4" },
  { from: [-0.7, 4, -2], to: [0.7, 7.4, -0.6], color: "#4f6b3c" },
  { from: [-0.9, 7, -2.2], to: [0.9, 8.6, -0.4], color: "#cbbf9c" },
  { from: [-0.6, 8.4, -1.9], to: [0.6, 10.6, -0.7], color: "#ff9a3a" },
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

/** Carried by its handle, so it hangs below the hand. */
const CASE = { [Team.allies]: "#5d6339", [Team.axis]: "#565b58", [Team.comintern]: "#4b5a37" } as const;
const BRASS = "#c09a48";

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
    case Weapon.ammoBox:
      return [
        { from: [-3.4, -1, -8], to: [3.4, 8, 5], color: CASE[team] },
        { from: [-3.5, 6, -8.1], to: [3.5, 7, 5.1], color: "#33372f" },
        { from: [-3.5, 2, -4.5], to: [3.5, 4.4, 1.5], color: "#e2dcc6" },
        { from: [-0.6, 8, -4], to: [0.6, 9.4, 1], color: STEEL },
      ];
  }
}
