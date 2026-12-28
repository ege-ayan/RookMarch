import { TICKS_PER_SECOND } from "../rules.ts";

/** The things on a map that do something once somebody has paid for it. */
export const EngineKind = {
  /** Gives all others power that need it, for the rest of the night. */
  generator: 0,
  /** Wires across a way that hold the dead and kill them. */
  fence: 1,
  /** Blades that rise from the floor. */
  saw: 2,
  /** Pipes that spit fire. */
  burner: 3,
  /** Calls all of the dead to it. */
  bell: 4,
  /** A drink that heals. */
  well: 5,
  /** A gun that finds the dead by itself. */
  gunner: 6,
  /** Makes all of the dead dance. */
  organ: 7,
  /** Sends a load of nails down a street. */
  cannon: 8,
  /** Takes somebody to another part of the map. */
  cart: 9,
} as const;
export type EngineKind = (typeof EngineKind)[keyof typeof EngineKind];

export type EngineTraits = {
  price: number;
  /** For how long it works once it has been started, and how long it takes until it can be again. 0 for what is done at once. */
  worksTicks: number;
  restsTicks: number;
  /** Does nothing until the generator runs. */
  needsPower: boolean;
};

const second = TICKS_PER_SECOND;

export const ENGINE_TRAITS: Readonly<Record<EngineKind, EngineTraits>> = {
  [EngineKind.generator]: { price: 1000, worksTicks: 0, restsTicks: 0, needsPower: false },
  [EngineKind.fence]: { price: 800, worksTicks: 25 * second, restsTicks: 35 * second, needsPower: true },
  [EngineKind.saw]: { price: 1000, worksTicks: 25 * second, restsTicks: 35 * second, needsPower: true },
  [EngineKind.burner]: { price: 900, worksTicks: 20 * second, restsTicks: 35 * second, needsPower: false },
  [EngineKind.bell]: { price: 750, worksTicks: 14 * second, restsTicks: 60 * second, needsPower: false },
  [EngineKind.well]: { price: 250, worksTicks: 0, restsTicks: 25 * second, needsPower: false },
  [EngineKind.gunner]: { price: 1500, worksTicks: 45 * second, restsTicks: 30 * second, needsPower: false },
  [EngineKind.organ]: { price: 2500, worksTicks: 9 * second, restsTicks: 90 * second, needsPower: true },
  [EngineKind.cannon]: { price: 600, worksTicks: 0, restsTicks: 18 * second, needsPower: false },
  [EngineKind.cart]: { price: 150, worksTicks: 0, restsTicks: 6 * second, needsPower: false },
};

/** How it stands with one of them. */
export const EngineStatus = {
  /** Waits for the generator. */
  dead: 0,
  ready: 1,
  works: 2,
  rests: 3,
} as const;
export type EngineStatus = (typeof EngineStatus)[keyof typeof EngineStatus];
export const ENGINE_STATUSES: readonly EngineStatus[] = Object.values(EngineStatus);

/** `until` is the tick at which it stops to work or to rest. 0 for what has no end. */
export type EngineState = { status: EngineStatus; until: number };
