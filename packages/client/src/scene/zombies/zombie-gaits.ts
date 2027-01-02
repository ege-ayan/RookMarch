import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";

/** How one carries itself: how far it leans, and how high its arms are, in radians. */
export type Gait = {
  lean: number;
  arms: number;
  swing: number;
  legs: number;
  /** How far one leg lags behind the other, from 0 to 1. */
  limps?: number;
  /** How far the head jerks about, in radians. */
  twitches?: number;
};

export const GAITS: Readonly<Record<ZombieKind, Gait>> = {
  // On its feet for days, and not once asked whether it wanted to be.
  [ZombieKind.walker]: { lean: 0.26, arms: 0.75, swing: 0.3, legs: 0.7, limps: 0.5, twitches: 0.1 },
  [ZombieKind.runner]: { lean: 0.6, arms: 0.9, swing: 1, legs: 1.05, twitches: 0.12 },
  [ZombieKind.howler]: { lean: 0.2, arms: 0.3, swing: 0.4, legs: 0.65 },
  [ZombieKind.ox]: { lean: 0.3, arms: 0.4, swing: 0.45, legs: 0.7 },
};
