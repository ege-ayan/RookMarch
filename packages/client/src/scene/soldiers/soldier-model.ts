import { Team } from "@rookmarch/shared/team";

import type { ModelBox, Solid } from "../solid/box-model.ts";
import { tiers } from "../solid/shapes.ts";
import { PARACHUTE } from "./parachute.ts";
import { collar, headgearOf, kitOf, UNIFORMS, type Uniform } from "./uniforms.ts";

export const SOLDIER_VOXEL_METRES = 0.06;

/** Lengths between joints, in voxels. The hand ends with the fist, and the foot with the ground. */
export const THIGH_LENGTH = 7;
export const SHIN_LENGTH = 4.9;
export const FOOT_HEIGHT = 1.1;
export const TORSO_LENGTH = 10;
export const UPPER_ARM_LENGTH = 4.7;
export const FOREARM_LENGTH = 4.6;
export const SHOULDER = { across: 3.6, up: 8.8 } as const;
export const HIP_ACROSS = 1.45;

/** The rigid parts a soldier is put together from. Each is measured from the joint that it turns about. */
export type SoldierPart = "head" | "torso" | "hips" | "upperArm" | "forearm" | "thigh" | "shin" | "foot" | "parachute";

const SKIN = { light: "#cf9f78", dark: "#b98560" } as const;
const EYES = "#2a211b";
const SOLE = "#14110f";

export function soldierModel(team: Team): Readonly<Record<SoldierPart, readonly Solid[]>> {
  const uniform = UNIFORMS[team];
  const { head, torso, ...others } = unladen(team, uniform);
  return {
    ...others,
    head: [...head, ...headgearOf(team, uniform)],
    torso: [...torso, ...kitOf(team, uniform)],
  };
}

/** Somebody in a uniform of a team, or one cut like it, with nothing on their head and nothing to carry. */
export function unladen(team: Team, uniform: Uniform): Readonly<Record<SoldierPart, readonly Solid[]>> {
  return {
    head: face(uniform),
    torso: torsoOf(team, uniform),
    hips: hipsOf(uniform),
    upperArm: [
      tiers(
        [
          { y: -5.3, half: 0.95, z: [-0.95, 0.95], cut: 0.35 },
          { y: -1.5, half: 1.15, z: [-1.2, 1.2], cut: 0.4 },
          { y: 0.6, half: 1.2, z: [-1.3, 1.3], cut: 0.45 },
          { y: 1.3, half: 0.75, z: [-0.9, 0.9], cut: 0.4 },
        ],
        uniform.jacket,
      ),
    ],
    forearm: forearmOf(uniform),
    thigh: thighOf(team, uniform),
    shin: shinOf(team, uniform),
    foot: footOf(uniform),
    parachute: PARACHUTE,
  };
}

function face({ hair }: Uniform): Solid[] {
  return [
    tiers(
      [
        { y: -0.6, half: 1.05, z: [-0.9, 1.1], cut: 0.4 },
        { y: 1.2, half: 1.05, z: [-0.9, 1.1], cut: 0.4 },
      ],
      SKIN.dark,
    ),
    tiers(
      [
        { y: 0.6, half: 1.15, z: [-1.95, 0.9], cut: 0.4 },
        { y: 1.6, half: 1.75, z: [-2.05, 1.5], cut: 0.5 },
        { y: 3, half: 2, z: [-2.05, 1.9], cut: 0.5 },
        { y: 5.2, half: 1.95, z: [-1.95, 1.9], cut: 0.5 },
      ],
      SKIN.light,
    ),
    // The nose, the ears, the mouth, and the eyes under their brows.
    tiers(
      [
        { y: 1.9, half: 0.4, z: [-2.6, -1.9] },
        { y: 3.3, half: 0.25, z: [-2.2, -1.9] },
      ],
      SKIN.dark,
    ),
    ...[-2.25, 1.9].map((x): ModelBox => ({ from: [x, 2, -0.35], to: [x + 0.35, 3.4, 0.55], color: SKIN.dark })),
    { from: [-0.7, 1.15, -2.1], to: [0.7, 1.4, -1.9], color: "#8f5a44" },
    ...[-1.25, 0.5].flatMap((x): ModelBox[] => [
      { from: [x, 2.85, -2.12], to: [x + 0.75, 3.35, -1.9], color: EYES },
      { from: [x - 0.1, 3.5, -2.16], to: [x + 0.85, 3.8, -1.9], color: hair },
    ]),
    tiers(
      [
        { y: 1.7, half: 1.7, z: [0.7, 2], cut: 0.4 },
        { y: 4.8, half: 2.1, z: [0.3, 2.1], cut: 0.5 },
      ],
      hair,
    ),
  ];
}

function torsoOf(team: Team, uniform: Uniform): Solid[] {
  const { jacket } = uniform;
  return [
    tiers(
      [
        { y: -0.4, half: 2.65, z: [-1.75, 1.75], cut: 0.7 },
        { y: 2.6, half: 2.75, z: [-1.9, 1.85], cut: 0.7 },
        { y: 6.8, half: 3.2, z: [-2.15, 2.05], cut: 0.8 },
        { y: 9, half: 3.15, z: [-1.8, 1.8], cut: 0.8 },
        { y: 10, half: 1.7, z: [-1.35, 1.35], cut: 0.6 },
      ],
      jacket,
    ),
    // The row of buttons.
    { from: [-0.12, 2, -2.2], to: [0.12, 8.6, -1.8], color: "#3a3226" },
    ...(team === Team.axis ? [] : [collar(jacket)]),
  ];
}

/** The seat of the trousers under the skirt of the jacket. */
function hipsOf({ jacket, trousers }: Uniform): Solid[] {
  return [
    tiers(
      [
        { y: -1.7, half: 2.5, z: [-1.5, 1.6], cut: 0.6 },
        { y: 0.6, half: 2.65, z: [-1.7, 1.75], cut: 0.7 },
      ],
      trousers,
    ),
    tiers(
      [
        { y: -1.4, half: 3, z: [-2, 2.05], cut: 0.7 },
        { y: 0.9, half: 2.75, z: [-1.85, 1.85], cut: 0.7 },
      ],
      jacket,
    ),
  ];
}

/** Down to a fist that is closed around something. */
function forearmOf({ jacket }: Uniform): Solid[] {
  const hand = -FOREARM_LENGTH;
  return [
    tiers(
      [
        { y: hand + 1.1, half: 0.85, z: [-0.85, 0.85], cut: 0.3 },
        { y: hand + 1.7, half: 0.92, z: [-0.92, 0.92], cut: 0.3 },
        { y: 0.5, half: 1, z: [-1, 1], cut: 0.35 },
      ],
      jacket,
    ),
    tiers(
      [
        { y: hand - 0.85, half: 0.6, z: [-0.7, 0.7], cut: 0.25 },
        { y: hand - 0.2, half: 0.75, z: [-0.8, 0.8], cut: 0.2 },
        { y: hand + 1.2, half: 0.62, z: [-0.65, 0.65], cut: 0.2 },
      ],
      SKIN.light,
    ),
    { from: [-0.62, hand - 0.9, -0.85], to: [0.62, hand + 0.1, -0.5], color: SKIN.dark },
  ];
}

/** The skirts of a Soviet coat swing with the legs. */
function thighOf(team: Team, { jacket, trousers }: Uniform): Solid[] {
  const leg = tiers(
    [
      { y: -7.4, half: 1.1, z: [-1.15, 1.15], cut: 0.4 },
      { y: -3, half: 1.35, z: [-1.45, 1.4], cut: 0.5 },
      { y: 0.8, half: 1.4, z: [-1.6, 1.6], cut: 0.5 },
    ],
    trousers,
  );
  if (team !== Team.comintern) {
    return [leg];
  }
  const skirt = tiers(
    [
      { y: -4.6, half: 1.75, z: [-1.95, 1.95], cut: 0.5 },
      { y: 0.9, half: 1.55, z: [-1.8, 1.8], cut: 0.5 },
    ],
    jacket,
  );
  return [leg, skirt];
}

/** Americans wear leggings over low shoes, and the others boots up to the knee. */
function shinOf(team: Team, { trousers, webbing, boots }: Uniform): Solid[] {
  const isLaced = team === Team.allies;
  return [
    tiers(
      [
        { y: -1.2, half: 1.15, z: [-1.15, 1.25], cut: 0.4 },
        { y: 0.6, half: 1.1, z: [-1.2, 1.1], cut: 0.4 },
      ],
      trousers,
    ),
    tiers(
      [
        { y: -5.1, half: 0.95, z: [-0.95, 1], cut: 0.35 },
        { y: -2.4, half: 1.12, z: [-1.05, 1.4], cut: 0.4 },
        { y: -0.8, half: 1.25, z: [-1.2, 1.35], cut: 0.4 },
      ],
      isLaced ? webbing : boots,
    ),
  ];
}

function footOf({ boots }: Uniform): Solid[] {
  return [
    tiers(
      [
        { y: -0.85, half: 1.15, z: [-2.7, 1.25], cut: 0.45 },
        { y: -0.2, half: 1.1, z: [-2.4, 1.2], cut: 0.5 },
        { y: 0.5, half: 1, z: [-1, 1.1], cut: 0.35 },
      ],
      boots,
    ),
    tiers(
      [
        { y: -1.1, half: 1.18, z: [-2.72, 1.3], cut: 0.45 },
        { y: -0.8, half: 1.18, z: [-2.72, 1.3], cut: 0.45 },
      ],
      SOLE,
    ),
  ];
}
