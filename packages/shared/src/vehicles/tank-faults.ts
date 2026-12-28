import { TICKS_PER_SECOND } from "../rules.ts";

/** What can be broken in a tank without destroying it. The crew mends it by itself. */
export const TankFault = {
  /** Crawls. */
  engine: 0,
  /** Stands still. */
  tracks: 1,
  /** Cannot fire. */
  gun: 2,
  /** Hardly turns its turret. */
  turret: 3,
  /** Loads slowly. */
  crew: 4,
} as const;
export type TankFault = (typeof TankFault)[keyof typeof TankFault];

export const TANK_FAULTS: readonly TankFault[] = Object.values(TankFault);

/** Ticks until each fault is mended, 0 for what works. */
export type TankFaults = Readonly<Record<TankFault, number>>;

export const NO_FAULTS: TankFaults = {
  [TankFault.engine]: 0,
  [TankFault.tracks]: 0,
  [TankFault.gun]: 0,
  [TankFault.turret]: 0,
  [TankFault.crew]: 0,
};

export const MENDING_TICKS: TankFaults = {
  [TankFault.engine]: TICKS_PER_SECOND * 12,
  [TankFault.tracks]: TICKS_PER_SECOND * 6,
  [TankFault.gun]: TICKS_PER_SECOND * 5,
  [TankFault.turret]: TICKS_PER_SECOND * 10,
  [TankFault.crew]: TICKS_PER_SECOND * 10,
};

/** What is left of the speed and of the turning of the turret. */
export const FAULTY_SHARE = { engine: 0.4, turret: 0.25 } as const;

/** Breaks these too. What is broken already takes as long again. */
export function withFaults(faults: TankFaults, broken: Iterable<TankFault>): TankFaults {
  const next = { ...faults };
  for (const fault of broken) {
    next[fault] = MENDING_TICKS[fault];
  }
  return next;
}

/** The very same object while nothing is broken. */
export function mended(faults: TankFaults): TankFaults {
  if (TANK_FAULTS.every((fault) => faults[fault] === 0)) {
    return faults;
  }
  const left = (fault: TankFault): number => Math.max(0, faults[fault] - 1);
  return {
    [TankFault.engine]: left(TankFault.engine),
    [TankFault.tracks]: left(TankFault.tracks),
    [TankFault.gun]: left(TankFault.gun),
    [TankFault.turret]: left(TankFault.turret),
    [TankFault.crew]: left(TankFault.crew),
  };
}
