import type { ModelBox } from "../solid/box-model.ts";

/** How high over the grip of a weapon the eye looks along its sights, in voxels. */
export const SIGHT_HEIGHT = 3.7;

const STEEL = "#33363a";
const BRIGHT_STEEL = "#6b7078";

/** A post between two ears in front, and a notch behind. Both lie at places along the barrel, in voxels. */
export function ironSights(front: number, rear: number, foot = 1.1): ModelBox[] {
  return [
    { from: [-0.6, foot, front - 0.6], to: [0.6, 2, front + 0.8], color: STEEL },
    { from: [-0.18, 1.8, front], to: [0.18, SIGHT_HEIGHT, front + 0.4], color: BRIGHT_STEEL },
    { from: [-0.75, 1.8, front], to: [-0.5, SIGHT_HEIGHT + 0.3, front + 0.4], color: STEEL },
    { from: [0.5, 1.8, front], to: [0.75, SIGHT_HEIGHT + 0.3, front + 0.4], color: STEEL },
    { from: [-0.55, foot, rear - 0.3], to: [0.55, 2.9, rear + 0.7], color: STEEL },
    { from: [-0.55, 2.9, rear], to: [-0.27, SIGHT_HEIGHT, rear + 0.4], color: STEEL },
    { from: [0.27, 2.9, rear], to: [0.55, SIGHT_HEIGHT, rear + 0.4], color: STEEL },
  ];
}
