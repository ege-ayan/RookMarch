import { Team } from "@rookmarch/shared/team";

import type { ModelBox } from "../solid/box-model.ts";
import { LAUNCHER_MODEL } from "../weapons/launcher-model.ts";
import { LIGHT_MACHINE_GUN_MODEL } from "../weapons/light-machine-gun-model.ts";
import { RIFLE_MODEL } from "../weapons/rifle-model.ts";
import { SUBMACHINE_GUN_MODEL } from "../weapons/submachine-gun-model.ts";

export const SOLDIER_VOXEL_METRES = 0.06;

/** Lengths between joints, in voxels. */
export const THIGH_LENGTH = 7;
export const SHIN_LENGTH = 6;
export const TORSO_LENGTH = 10;
export const SHOULDER = { across: 4, up: 9 } as const;
export const HIP_ACROSS = 1.5;

/** The rigid parts a soldier is put together from. Weapons have voxels of their own size. */
export type SoldierPart =
  | "head"
  | "torso"
  | "arm"
  | "thigh"
  | "shin"
  | "rifle"
  | "submachineGun"
  | "lightMachineGun"
  | "launcher"
  | "parachute";

type Uniform = { jacket: string; trousers: string; webbing: string; boots: string; helmet: string };

const UNIFORMS: Readonly<Record<Team, Uniform>> = {
  [Team.allies]: { jacket: "#7d7349", trousers: "#6a6340", webbing: "#4a4429", boots: "#4a3018", helmet: "#4d5a2c" },
  [Team.axis]: { jacket: "#5b6a66", trousers: "#4c5556", webbing: "#26231f", boots: "#1c1a19", helmet: "#3d4648" },
};
const SKIN = "#c99a74";
const EYES = "#2a211b";

const CANOPY = { light: "#d9d3bd", dark: "#bdb69c", line: "#8f8a78" } as const;

/** Measured from between the shoulders. */
const PARACHUTE: readonly ModelBox[] = [
  { from: [-34, 66, -34], to: [34, 72, 34], color: CANOPY.dark },
  { from: [-42, 58, -24], to: [42, 66, 24], color: CANOPY.light },
  { from: [-24, 58, -42], to: [24, 66, 42], color: CANOPY.light },
  { from: [-24, 72, -24], to: [24, 77, 24], color: CANOPY.light },
  { from: [-10, 77, -10], to: [10, 79, 10], color: CANOPY.dark },
  ...[-1, 1].flatMap((side): ModelBox[] => [
    { from: [side * 3 - 0.4, 0, -0.4], to: [side * 3 + 0.4, 58, 0.4], color: CANOPY.line },
    { from: [side * 24 - 0.4, 40, -0.4], to: [side * 24 + 0.4, 58, 0.4], color: CANOPY.line },
    { from: [-0.4, 40, side * 24 - 0.4], to: [0.4, 58, side * 24 + 0.4], color: CANOPY.line },
    { from: [Math.min(0, side * 24), 39.6, -0.4], to: [Math.max(0, side * 24), 40.4, 0.4], color: CANOPY.line },
    { from: [-0.4, 39.6, Math.min(0, side * 24)], to: [0.4, 40.4, Math.max(0, side * 24)], color: CANOPY.line },
  ]),
];

/** The American helmet is round; the German one reaches down over the ears and neck. */
function helmetOf(team: Team, color: string): ModelBox[] {
  const crown: ModelBox = { from: [-2.3, 4.6, -2.3], to: [2.3, 6.8, 2.3], color };
  return team === Team.allies
    ? [crown, { from: [-2.6, 4, -2.9], to: [2.6, 4.9, 2.6], color }]
    : [
        crown,
        { from: [-2.7, 4, -3], to: [2.7, 4.8, 2.8], color },
        { from: [-2.8, 2.2, -0.6], to: [-2.1, 4.8, 2.9], color },
        { from: [2.1, 2.2, -0.6], to: [2.8, 4.8, 2.9], color },
        { from: [-2.8, 2.2, 2.1], to: [2.8, 4.8, 3.1], color },
      ];
}

export function soldierModel(team: Team): Readonly<Record<SoldierPart, readonly ModelBox[]>> {
  const { jacket, trousers, webbing, boots, helmet } = UNIFORMS[team];
  return {
    head: [
      { from: [-1, 0, -1], to: [1, 1, 1], color: SKIN },
      { from: [-2, 1, -2], to: [2, 5, 2], color: SKIN },
      { from: [-1.5, 2.5, -2.1], to: [-0.5, 3.5, -2], color: EYES },
      { from: [0.5, 2.5, -2.1], to: [1.5, 3.5, -2], color: EYES },
      ...helmetOf(team, helmet),
    ],
    torso: [
      { from: [-3, 0, -2], to: [3, 10, 2], color: jacket },
      { from: [-3.2, 1, -2.2], to: [3.2, 2.5, 2.2], color: webbing },
      { from: [-2.4, 2.5, -2.2], to: [-1.4, 10, 2.2], color: webbing },
      { from: [1.4, 2.5, -2.2], to: [2.4, 10, 2.2], color: webbing },
      { from: [-2.2, 4, 2], to: [2.2, 9, 4], color: trousers },
    ],
    arm: [
      { from: [-1, -7, -1], to: [1, 1, 1], color: jacket },
      { from: [-0.9, -9, -0.9], to: [0.9, -7, 0.9], color: SKIN },
    ],
    thigh: [{ from: [-1.4, -7, -1.5], to: [1.4, 1, 1.5], color: trousers }],
    shin: [
      { from: [-1.3, -4, -1.3], to: [1.3, 0.5, 1.3], color: trousers },
      { from: [-1.5, -6, -2.4], to: [1.5, -3, 1.5], color: boots },
    ],
    rifle: RIFLE_MODEL,
    submachineGun: SUBMACHINE_GUN_MODEL,
    lightMachineGun: LIGHT_MACHINE_GUN_MODEL,
    launcher: LAUNCHER_MODEL,
    parachute: PARACHUTE,
  };
}
