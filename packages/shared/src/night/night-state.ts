import type { Carried } from "../combat/soldier.ts";
import type { Position } from "../movement/collision.ts";
import type { Boon } from "./boons.ts";
import type { EngineState } from "./engines.ts";
import type { Omen } from "./omens.ts";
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
  /** How often each of the weapons that they carry has been polished. */
  polish: Polish;
  /** How far a streak of kills has got them, and the tick at which they lose a step of that. */
  heat: number;
  coolsAt: number;
};

/** By the name of the place where somebody carries the weapon. */
export type Polish = Readonly<Record<keyof Carried, number>>;
export const UNPOLISHED: Polish = { first: 0, second: 0, blade: 0 };

export type NightState = {
  phase: NightPhase;
  /** The one that goes on, that was last, or that comes next. */
  wave: number;
  /** The tick at which the phase ends, 0 for a wave, which ends with the last of the dead. */
  endsAt: number;
  /** How many of the dead of this wave are still to be laid to rest. */
  left: number;
  /** What the night does to everybody now, and until when. 0 for what has no end of its own. */
  omen: { kind: Omen; until: number };
  survivors: readonly Survivor[];
  /** The large ones that are up. `share` is what is left of the health of each. */
  heavies: readonly { kind: ZombieKind; share: number }[];
  puddles: readonly Puddle[];
  /** What people have thrown that goes on for a while. */
  toys: readonly Toy[];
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
export const ToyKind = {
  /** An alarm clock, which draws all of the dead to it. */
  alarmClock: 0,
  /** A snow globe, whose blizzard draws in whoever is near. */
  snowGlobe: 1,
} as const;
export type ToyKind = (typeof ToyKind)[keyof typeof ToyKind];
export const TOY_KINDS: readonly ToyKind[] = Object.values(ToyKind);
export type Toy = Lying & { kind: ToyKind };
export type Gift = Lying & { kind: Boon };

/** How long someone who is down holds out, by how often that has happened to them in the wave. */
export const BLEEDING_SECONDS = [45, 30, 15] as const;
