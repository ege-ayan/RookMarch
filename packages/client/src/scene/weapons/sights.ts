import type { ModelBox } from "../solid/box-model.ts";

/** How high over the grip of a weapon the eye looks along its sights, in voxels. */
export const SIGHT_HEIGHT = 3.7;

const STEEL = "#33363a";
const BRIGHT_STEEL = "#6b7078";
const BRASS = "#b08a3c";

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

/** A bead in front and a groove behind it: all that a shotgun has to aim with. */
export function beadSight(front: number, rear: number, top: number): ModelBox[] {
  return [
    { from: [-0.22, top, front], to: [0.22, SIGHT_HEIGHT, front + 0.5], color: BRASS },
    { from: [-0.7, top, rear], to: [-0.3, SIGHT_HEIGHT - 0.2, rear + 0.8], color: STEEL },
    { from: [0.3, top, rear], to: [0.7, SIGHT_HEIGHT - 0.2, rear + 0.8], color: STEEL },
  ];
}

/** Low sights on a riser, so that the eye finds them where it does on every other weapon. */
export function smallSights(front: number, rear: number, top: number): ModelBox[] {
  return [
    { from: [-0.16, top, front], to: [0.16, SIGHT_HEIGHT, front + 0.5], color: BRIGHT_STEEL },
    { from: [-0.55, top, rear], to: [0.55, SIGHT_HEIGHT - 0.6, rear + 0.6], color: STEEL },
    { from: [-0.55, top, rear], to: [-0.25, SIGHT_HEIGHT, rear + 0.6], color: STEEL },
    { from: [0.25, top, rear], to: [0.55, SIGHT_HEIGHT, rear + 0.6], color: STEEL },
  ];
}
