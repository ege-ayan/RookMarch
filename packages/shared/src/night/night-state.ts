import type { Position } from "../movement/collision.ts";
import type { ZombieKind } from "./zombie-kinds.ts";

export const NightPhase = {
  /** Time to breathe until the next wave. */
  rest: 0,
  wave: 1,
  /** Nobody is left standing. */
  lost: 2,
  /** The sun rises over whoever has held out. */
  dawn: 3,
} as const;
export type NightPhase = (typeof NightPhase)[keyof typeof NightPhase];
export const NIGHT_PHASES: readonly NightPhase[] = Object.values(NightPhase);

/** How it stands with someone. Those who are down can be helped up, and the dead come back after the wave. */
export const Fate = { up: 0, down: 1, dead: 2 } as const;
export type Fate = (typeof Fate)[keyof typeof Fate];
export const FATES: readonly Fate[] = Object.values(Fate);

/** What everyone is told about one of the people in a night. */
export type Survivor = {
  playerId: number;
  /** To be spent. */
  points: number;
  fate: Fate;
  /** The tick at which someone who is down dies. */
  until: number;
  /** How far they have been helped up, from 0 to 1. */
  revival: number;
  /** Down, but sure to get up by themselves, or able to by a kill. */
  hasHope: boolean;
  /** How often the armourer has worked for them. */
  tuning: number;
  /** How often they have bought smelling salts. */
  saltsBought: number;
};

export type NightState = {
  phase: NightPhase;
  /** The one that goes on, that was last, or that comes next. */
  wave: number;
  /** The tick at which the phase ends, 0 for a wave, which ends with the last of the dead. */
  endsAt: number;
  /** How many of the dead of this wave are still to be laid to rest. */
  left: number;
  survivors: readonly Survivor[];
  /** The largest one that is up. `share` is what is left of its health. */
  heavy: { kind: ZombieKind; share: number } | null;
  /** Where a drowned one has burst, which nobody should walk through. */
  pools: readonly Pool[];
  /** The points still to be paid for each door of the map, 0 for those that are open. */
  doors: readonly number[];
};

/** `until` is the tick at which it is dry. */
export type Pool = { place: Position; until: number };

/** How long someone who is down holds out, by how often that has happened to them in the wave. */
export const BLEEDING_SECONDS = [45, 30, 15] as const;
