import type { Position } from "../movement/collision.ts";
import type { Boon } from "./boons.ts";
import type { EngineState } from "./engines.ts";
import type { PuddleKind } from "./puddles.ts";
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
  /** The large ones that are up. `share` is what is left of the health of each. */
  heavies: readonly { kind: ZombieKind; share: number }[];
  puddles: readonly Puddle[];
  /** Alarm clocks that ring, and draw all of the dead to them. */
  clocks: readonly Lying[];
  /** What some of the dead have left for whoever is quick. */
  gifts: readonly Gift[];
  /** What helps everybody now, and until when. */
  boons: readonly { kind: Boon; until: number }[];
  /** The points still to be paid for each door of the map, 0 for those that are open. */
  doors: readonly number[];
  /** One for each engine of the map. */
  engines: readonly EngineState[];
};

/** Something on the ground. `until` is the tick at which it is gone. */
export type Lying = { place: Position; until: number };
export type Puddle = Lying & { kind: PuddleKind };
export type Gift = Lying & { kind: Boon };

/** How long someone who is down holds out, by how often that has happened to them in the wave. */
export const BLEEDING_SECONDS = [45, 30, 15] as const;
