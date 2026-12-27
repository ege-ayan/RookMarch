import { Team } from "@rookmarch/shared/team";

import type { Solid } from "../solid/box-model.ts";
import type { Model } from "../solid/fleet.ts";
import { PAPER_WHITE, sideCross, sideStar } from "../solid/insignia.ts";
import { mirrored } from "../solid/mirrored.ts";

export const FLAG_VOXEL_METRES = 0.1;
export const POLE_METRES = 7.4;

const POLE = POLE_METRES / FLAG_VOXEL_METRES;
const WOOD = "#6d5a3d";

/** Measured from the ground. */
export const POLE_MODEL: readonly Solid[] = [
  { from: [-3, 0, -3], to: [3, 2, 3], color: "#7c7768" },
  { from: [-0.7, 2, -0.7], to: [0.7, POLE, 0.7], color: WOOD },
  { from: [-1.1, POLE, -1.1], to: [1.1, POLE + 2, 1.1], color: "#c9a13d" },
];

/** Cloth that hangs from the pole by its upper corner, and streams along z. */
const CLOTH = { long: 25, high: 16, half: 0.3 } as const;
const MIDDLE = [CLOTH.half + 0.06, -CLOTH.high / 2, 1 + CLOTH.long / 2] as const;

function flagOf(color: string, sign: readonly Solid[]): Model<"cloth"> {
  const { long, high, half } = CLOTH;
  return {
    cloth: [{ from: [-half, -high, 1], to: [half, 0, 1 + long], color }, ...sign.flatMap((solid) => mirrored(solid))],
  };
}

/** What each side paints on its vehicles, on cloth. */
export const FLAG_MODELS: Readonly<Record<Team, Model<"cloth">>> = {
  [Team.allies]: flagOf("#5c7032", [sideStar(MIDDLE, 6, PAPER_WHITE)]),
  [Team.axis]: flagOf("#5a646a", sideCross(MIDDLE, 6)),
  [Team.comintern]: flagOf("#b3271c", [sideStar(MIDDLE, 6, "#e9bd45")]),
};
