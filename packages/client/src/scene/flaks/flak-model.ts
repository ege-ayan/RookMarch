import { Team } from "@rookmarch/shared/team";

import type { ModelBox } from "../solid/box-model.ts";
import type { TeamModels } from "../solid/fleet.ts";
import { mirrored } from "../solid/mirrored.ts";

export const FLAK_VOXEL_METRES = 0.1;

/**
 * The parts of a flak gun. The base is measured from the ground. The mount turns about the point that
 * the barrel tilts about, and both are measured from there.
 */
export type FlakPart = "base" | "mount" | "barrel";

const STEEL = "#3a3d40";
const BRASS = "#a5813a";

function flakIn(body: string, dark: string): Readonly<Record<FlakPart, readonly ModelBox[]>> {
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

export const FLAK_MODELS: TeamModels<FlakPart> = {
  [Team.allies]: flakIn("#5d6239", "#474c2b"),
  [Team.axis]: flakIn("#6b706a", "#4a4f4c"),
};
