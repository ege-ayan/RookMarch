import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";

/** How one carries itself: how far it leans, and how high its arms are, in radians. */
export type Gait = {
  lean: number;
  arms: number;
  swing: number;
  legs: number;
  /** Runs on its hands as well. */
  isOnAllFours?: boolean;
  /** Its legs hang still, as something else carries it. */
  isCarried?: boolean;
};

const MARCH: Gait = { lean: 0.12, arms: 0.6, swing: 0.2, legs: 0.6 };
/** Of whoever is so heavy that every step costs something. */
const LUMBER: Gait = { lean: 0.22, arms: 0.35, swing: 0.3, legs: 0.5 };

export const GAITS: Readonly<Record<ZombieKind, Gait>> = {
  [ZombieKind.shambler]: { lean: 0.24, arms: 0.5, swing: 0.16, legs: 0.42 },
  [ZombieKind.jogger]: { lean: 0.36, arms: 1.35, swing: 0.2, legs: 0.7 },
  [ZombieKind.sprinter]: { lean: 0.55, arms: 0.9, swing: 0.95, legs: 1 },
  [ZombieKind.creeper]: { lean: 1.32, arms: 1.35, swing: 0.8, legs: 1, isOnAllFours: true },
  [ZombieKind.trencher]: { lean: 0.2, arms: 0.8, swing: 0.24, legs: 0.6 },
  [ZombieKind.drowned]: { lean: 0.05, arms: 0.3, swing: 0.14, legs: 0.36 },
  [ZombieKind.howler]: { lean: 0.16, arms: 0.2, swing: 0.3, legs: 0.5 },
  [ZombieKind.leaper]: { lean: 0.8, arms: 1.1, swing: 0.8, legs: 0.95 },
  [ZombieKind.doorman]: { lean: 0.14, arms: 1.3, swing: 0.04, legs: 0.42 },
  [ZombieKind.conscript]: { lean: 0.18, arms: 0.7, swing: 0.1, legs: 0.6 },
  [ZombieKind.cinder]: { lean: 0.3, arms: 1.7, swing: 0.5, legs: 0.8 },
  [ZombieKind.courier]: { lean: 0.6, arms: 0.7, swing: 1.05, legs: 1.05 },
  [ZombieKind.digger]: { lean: 0.6, arms: 0.9, swing: 0.4, legs: 0.6 },
  [ZombieKind.sawbones]: { lean: 0.3, arms: 0.8, swing: 0.16, legs: 0.55 },
  [ZombieKind.drummer]: { lean: 0, arms: 1, swing: 0.5, legs: 0.85 },
  [ZombieKind.spitter]: { lean: -0.1, arms: 0.2, swing: 0.2, legs: 0.5 },
  [ZombieKind.frostbite]: { lean: 0.1, arms: 0.4, swing: 0.1, legs: 0.36 },
  [ZombieKind.wireman]: { lean: 0.2, arms: 0.9, swing: 0.5, legs: 0.6 },
  // It has no need of steps.
  [ZombieKind.shade]: { lean: 0.35, arms: 1.1, swing: 0.1, legs: 0.12 },
  [ZombieKind.widow]: { lean: 0.5, arms: 1.7, swing: 0.4, legs: 0.7 },
  [ZombieKind.ox]: { lean: 0.5, arms: 0.45, swing: 0.45, legs: 0.6 },
  [ZombieKind.butcher]: { lean: 0.15, arms: 0.5, swing: 0.4, legs: 0.65 },
  [ZombieKind.undertaker]: { lean: 0.35, arms: 0.4, swing: 0.24, legs: 0.5 },
  [ZombieKind.stoker]: LUMBER,
  [ZombieKind.bellringer]: { lean: 0.4, arms: 0.3, swing: 0.35, legs: 0.55 },
  [ZombieKind.sapper]: LUMBER,
  [ZombieKind.matron]: { lean: 0.1, arms: 0.7, swing: 0.3, legs: 0.4 },
  [ZombieKind.hussar]: { lean: 0.1, arms: 0.9, swing: 0.1, legs: 0, isCarried: true },
  [ZombieKind.oldIron]: LUMBER,
  [ZombieKind.organist]: { ...MARCH, lean: 0.05, arms: 0.9, swing: 0.3 },
  [ZombieKind.millpond]: { lean: 0.02, arms: 0.4, swing: 0.2, legs: 0.34 },
  [ZombieKind.bertha]: { lean: 0.1, arms: 0.5, swing: 0.16, legs: 0.4 },
  [ZombieKind.baron]: { lean: 0.35, arms: 0.7, swing: 0.6, legs: 0.85 },
  [ZombieKind.boilerman]: LUMBER,
  [ZombieKind.elmo]: { ...MARCH, arms: 1, swing: 0.3 },
  [ZombieKind.colossus]: { lean: 0.3, arms: 0.35, swing: 0.4, legs: 0.55 },
  [ZombieKind.winter]: MARCH,
  [ZombieKind.miller]: { ...MARCH, lean: 0.24, swing: 0.35 },
};
