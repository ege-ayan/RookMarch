import { Team } from "@rookmarch/shared/team";

import type { ModelBox, Solid } from "../solid/box-model.ts";
import { tiers } from "../solid/shapes.ts";

export const SOLDIER_VOXEL_METRES = 0.06;

/** Lengths between joints, in voxels. */
export const THIGH_LENGTH = 7;
export const SHIN_LENGTH = 6;
export const TORSO_LENGTH = 10;
export const SHOULDER = { across: 4, up: 9 } as const;
export const HIP_ACROSS = 1.5;

/** The rigid parts a soldier is put together from. */
export type SoldierPart = "head" | "torso" | "arm" | "thigh" | "shin" | "parachute";

type Uniform = { jacket: string; trousers: string; webbing: string; boots: string; helmet: string };

/** Green, blue-grey and brown, so that all three can be told apart from across a field. */
const UNIFORMS: Readonly<Record<Team, Uniform>> = {
  [Team.allies]: { jacket: "#68743f", trousers: "#566036", webbing: "#b0a677", boots: "#6b4526", helmet: "#465329" },
  [Team.axis]: { jacket: "#5a6a70", trousers: "#49565c", webbing: "#22201e", boots: "#1c1a19", helmet: "#3a4449" },
  [Team.comintern]: {
    jacket: "#9c7a48",
    trousers: "#6f5533",
    webbing: "#4c2f1a",
    boots: "#1f1b18",
    helmet: "#8d857a",
  },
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

const NET = "#6d7a45";
const FUR = "#b0a698";
const RED = "#c0352b";
const BRASS = "#d0a848";

/** The American helmet is round under its net, and the German one reaches down over the ears and neck. */
function headgearOf(team: Team, color: string): Solid[] {
  switch (team) {
    case Team.allies:
      return [
        dome(color),
        tiers(
          [
            { y: 4.1, half: 2.7, z: [-3.1, 2.7], cut: 1.2 },
            { y: 4.7, half: 2.7, z: [-3.1, 2.7], cut: 1.2 },
          ],
          NET,
        ),
      ];
    case Team.axis:
      return [
        dome(color),
        { from: [-2.7, 4, -3], to: [2.7, 4.8, 2.8], color },
        { from: [-2.8, 2.2, -0.6], to: [-2.1, 4.8, 2.9], color },
        { from: [2.1, 2.2, -0.6], to: [2.8, 4.8, 2.9], color },
        { from: [-2.8, 2.2, 2.1], to: [2.8, 4.8, 3.1], color },
      ];
    case Team.comintern:
      return furHat(color);
  }
}

function dome(color: string): Solid {
  return tiers(
    [
      { y: 4.2, half: 2.5, z: [-2.6, 2.6], cut: 0.9 },
      { y: 5.8, half: 2.4, z: [-2.4, 2.5], cut: 1 },
      { y: 7, half: 1.5, z: [-1.5, 1.6], cut: 0.8 },
    ],
    color,
  );
}

/** No helmet, but a hat of fur with a star and flaps over the ears. */
function furHat(cloth: string): ModelBox[] {
  return [
    { from: [-2.2, 4.8, -2.2], to: [2.2, 7.4, 2.2], color: cloth },
    { from: [-2.6, 4.2, -2.8], to: [2.6, 6.6, -2.1], color: FUR },
    { from: [-2.6, 4.2, 2.1], to: [2.6, 6.2, 2.7], color: FUR },
    ...[-1, 1].map(
      (side): ModelBox => ({
        from: [side < 0 ? -2.9 : 2.05, 1.4, -1.5],
        to: [side < 0 ? -2.05 : 2.9, 6.2, 1.9],
        color: FUR,
      }),
    ),
    { from: [-0.75, 4.8, -3], to: [0.75, 6.2, -2.8], color: RED },
  ];
}

/** A rolled cape from the left shoulder to the right hip. */
const ROLLED_CAPE: readonly ModelBox[] = [0, 1, 2, 3, 4].map((step) => ({
  from: [-3.4 + step * 1.3, 8 - step * 1.7, -2.8],
  to: [-1.6 + step * 1.3, 10.3 - step * 1.7, 2.5],
  color: "#6e6a5a",
}));

/** What each army wears over its jacket. */
function kitOf(team: Team, { trousers, webbing }: Uniform): ModelBox[] {
  const belt: ModelBox = { from: [-3.2, 1, -2.2], to: [3.2, 2.3, 2.2], color: webbing };
  switch (team) {
    case Team.allies:
      return [
        belt,
        ...straps(webbing),
        ...[-2.9, -1, 0.9].map((x): ModelBox => ({ from: [x, 1.1, -2.9], to: [x + 1.6, 2.9, -2.1], color: webbing })),
        { from: [-2.4, 3.4, 2], to: [2.4, 9.4, 4.4], color: webbing },
        { from: [-2.6, 7.6, 1.9], to: [2.6, 9.6, 4.6], color: trousers },
      ];
    case Team.axis:
      return [
        belt,
        ...straps(webbing),
        { from: [-0.6, 1.1, -2.4], to: [0.6, 2.3, -2.1], color: "#b9bcbc" },
        ...[-2.9, 1].map((x): ModelBox => ({ from: [x, 1, -3], to: [x + 1.9, 3, -2.1], color: webbing })),
        // The dark collar, and the tin of the gas mask.
        { from: [-2, 9.2, -2.15], to: [2, 10.2, 2.1], color: "#2f3d38" },
        { from: [-3, 1, 2.1], to: [2.6, 3.4, 4], color: "#4b564c" },
      ];
    case Team.comintern:
      return [
        belt,
        ...ROLLED_CAPE,
        { from: [-0.8, 0.9, -2.45], to: [0.8, 2.4, -2.1], color: BRASS },
        ...[-2, 0.8].map((x): ModelBox => ({ from: [x, 9.1, -2.2], to: [x + 1.2, 10, -1.9], color: RED })),
        // The seams of a quilted jacket.
        ...[-2.2, 2].map((x): ModelBox => ({ from: [x, 2.3, -2.08], to: [x + 0.2, 9, 2.08], color: "#7f6136" })),
        { from: [-2, 3, 2], to: [2, 8, 3.8], color: "#6e6a5a" },
      ];
  }
}

function straps(color: string): ModelBox[] {
  return [
    { from: [-2.4, 2.3, -2.2], to: [-1.6, 10.1, 2.2], color },
    { from: [1.6, 2.3, -2.2], to: [2.4, 10.1, 2.2], color },
  ];
}

/** The skirts of a Soviet coat swing with the legs. */
function thighOf(team: Team, { jacket, trousers }: Uniform): ModelBox[] {
  const leg: ModelBox = { from: [-1.4, -7, -1.5], to: [1.4, 1, 1.5], color: trousers };
  return team === Team.comintern ? [leg, { from: [-1.7, -5, -1.9], to: [1.7, 1, 1.9], color: jacket }] : [leg];
}

/** Americans wear leggings over low shoes, and the others boots up to the knee. */
function shinOf(team: Team, { trousers, webbing, boots }: Uniform): ModelBox[] {
  return team === Team.allies
    ? [
        { from: [-1.3, -1, -1.3], to: [1.3, 0.5, 1.3], color: trousers },
        { from: [-1.35, -4.6, -1.35], to: [1.35, -1, 1.35], color: webbing },
        { from: [-1.5, -6, -2.4], to: [1.5, -4.4, 1.5], color: boots },
      ]
    : [
        { from: [-1.3, -1, -1.3], to: [1.3, 0.5, 1.3], color: trousers },
        { from: [-1.45, -6, -1.5], to: [1.45, -0.6, 1.5], color: boots },
        { from: [-1.5, -6, -2.4], to: [1.5, -4.6, 1.5], color: boots },
      ];
}

export function soldierModel(team: Team): Readonly<Record<SoldierPart, readonly Solid[]>> {
  const uniform = UNIFORMS[team];
  const { jacket, helmet } = uniform;
  return {
    head: [
      { from: [-1, 0, -1], to: [1, 1, 1], color: SKIN },
      { from: [-2, 1, -2], to: [2, 5, 2], color: SKIN },
      { from: [-1.5, 2.5, -2.1], to: [-0.5, 3.5, -2], color: EYES },
      { from: [0.5, 2.5, -2.1], to: [1.5, 3.5, -2], color: EYES },
      ...headgearOf(team, helmet),
    ],
    torso: [{ from: [-3, 0, -2], to: [3, 10, 2], color: jacket }, ...kitOf(team, uniform)],
    arm: [
      { from: [-1, -7, -1], to: [1, 1, 1], color: jacket },
      { from: [-0.9, -9, -0.9], to: [0.9, -7, 0.9], color: SKIN },
    ],
    thigh: thighOf(team, uniform),
    shin: shinOf(team, uniform),
    parachute: PARACHUTE,
  };
}
