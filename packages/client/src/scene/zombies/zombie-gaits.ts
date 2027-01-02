import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";

/** How one carries itself: how far it leans, and how high its arms are, in radians. */
export type Gait = {
  lean: number;
  arms: number;
  swing: number;
  legs: number;
  /** Runs on its hands as well. */
  isOnAllFours?: boolean;
  /** How far one leg lags behind the other, from 0 to 1. */
  limps?: number;
  /** How far the head jerks about, in radians. */
  twitches?: number;
};

/** Of whoever is so heavy that every step costs something. */
const LUMBER: Gait = { lean: 0.22, arms: 0.35, swing: 0.3, legs: 0.5 };

export const GAITS: Readonly<Record<ZombieKind, Gait>> = {
  // Late for something, on shoes that were never made for it.
  [ZombieKind.guest]: { lean: 0.46, arms: 1.3, swing: 0.5, legs: 0.9, limps: 0.5, twitches: 0.25 },
  [ZombieKind.runner]: { lean: 0.6, arms: 0.9, swing: 1, legs: 1.05, twitches: 0.12 },
  [ZombieKind.creeper]: { lean: 1.32, arms: 1.35, swing: 0.8, legs: 1, isOnAllFours: true, twitches: 0.3 },
  [ZombieKind.trencher]: { lean: 0.24, arms: 0.8, swing: 0.4, legs: 0.75 },
  [ZombieKind.drowned]: { lean: 0.05, arms: 0.3, swing: 0.2, legs: 0.5, limps: 0.3 },
  [ZombieKind.howler]: { lean: 0.2, arms: 0.3, swing: 0.4, legs: 0.65 },
  [ZombieKind.leaper]: { lean: 0.8, arms: 1.1, swing: 0.8, legs: 0.95, twitches: 0.2 },
  [ZombieKind.doorman]: { lean: 0.14, arms: 1.3, swing: 0.04, legs: 0.5 },
  [ZombieKind.cinder]: { lean: 0.36, arms: 1.9, swing: 0.6, legs: 0.9, twitches: 0.35 },
  [ZombieKind.courier]: { lean: 0.6, arms: 0.7, swing: 1.05, legs: 1.05 },
  [ZombieKind.digger]: { lean: 0.6, arms: 0.9, swing: 0.4, legs: 0.7 },
  [ZombieKind.wireman]: { lean: 0.2, arms: 0.9, swing: 0.5, legs: 0.65, twitches: 0.5 },
  // It has no need of steps.
  [ZombieKind.shade]: { lean: 0.35, arms: 1.1, swing: 0.1, legs: 0.12 },
  [ZombieKind.widow]: { lean: 0.5, arms: 1.7, swing: 0.4, legs: 0.7 },
  [ZombieKind.patient]: { lean: 0.08, arms: 1.6, swing: 0.06, legs: 0.3 },
  [ZombieKind.porter]: { lean: 0.62, arms: 0.5, swing: 0.3, legs: 0.7 },
  [ZombieKind.impostor]: { lean: 0.5, arms: 1.5, swing: 0.6, legs: 1, twitches: 0.4 },
  [ZombieKind.butcher]: { lean: 0.18, arms: 0.5, swing: 0.5, legs: 0.75 },
  [ZombieKind.stoker]: LUMBER,
  // Always correct.
  [ZombieKind.concierge]: { lean: -0.04, arms: 0.25, swing: 0.06, legs: 0.42 },
  [ZombieKind.soprano]: { lean: 0.02, arms: 0.9, swing: 0.16, legs: 0.2 },
  [ZombieKind.foreman]: LUMBER,
  [ZombieKind.marshal]: { lean: 0.02, arms: 0.3, swing: 0.45, legs: 0.7, limps: 0.75 },
  // On its feet for days, and not once asked whether it wanted to be.
  [ZombieKind.walker]: { lean: 0.26, arms: 0.75, swing: 0.3, legs: 0.7, limps: 0.5, twitches: 0.1 },
  [ZombieKind.ox]: { lean: 0.3, arms: 0.4, swing: 0.45, legs: 0.7 },
};
