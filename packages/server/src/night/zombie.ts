import type { Position } from "@rookmarch/shared/movement/collision";
import { CRAWL_SPEED, ZOMBIE_TRAITS, ZombieAction, type ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import { NOWHERE } from "./horde-grid.ts";

/** How long each thing takes that has an end. */
export const ACTION_TICKS = {
  rise: Math.round(TICKS_PER_SECOND * 1.3),
  /** Long enough to be seen coming even over a slow network. */
  windUp: TICKS_PER_SECOND / 2,
  swipe: Math.round(TICKS_PER_SECOND * 0.85),
  stagger: Math.round(TICKS_PER_SECOND * 0.3),
} as const;

/** How much faster a siren makes them. */
const FRENZY = 1.35;

/** One of the dead that is up. `Horde` moves it. */
export type Zombie = {
  /** From 0 to 255. Others get the same one after its end. */
  readonly id: number;
  readonly kind: ZombieKind;
  /** Metres per second. */
  pace: number;
  readonly fullHealth: number;
  health: number;
  feet: Position;
  yaw: number;
  /** Metres per second, downwards. */
  fall: number;
  /** How high it was when it began to fall. */
  fellFrom: number;
  /** What its door or its plates can still take. */
  armour: number;
  action: ZombieAction;
  /** How long it has been busy with that. */
  actionTicks: number;
  /** Or a door, or plates. */
  hasHelmet: boolean;
  hasLegs: boolean;
  /** What its legs have taken so far. */
  legDamage: number;
  /** The node that it goes to. */
  next: number;
  /** Whom it strikes at. */
  preyId: number | null;
  /** Where it was when it last got on, and how long ago that was. */
  gotTo: Position;
  stuckTicks: number;
  /** Until it can do again what only its kind does, and how often it has done so. */
  cooldown: number;
  tricks: number;
  /** For so long it is faster than usual. */
  frenzyTicks: number;
  /** How it flies or charges, in metres per second. */
  dash: Position;
  /** For how long something has been in the way of a charge. */
  blockedTicks: number;
};

/** `luck` is from 0 to 1 and tells how fast it is among its kind. */
export function risen(
  id: number,
  { kind, feet, yaw, hasHelmet }: Pick<Zombie, "kind" | "feet" | "yaw" | "hasHelmet">,
  commonHealth: number,
  luck: number,
): Zombie {
  const { health, armour, speed } = ZOMBIE_TRAITS[kind];
  const fullHealth = Math.round(commonHealth * health);
  return {
    id,
    kind,
    pace: speed * (0.88 + luck * 0.24),
    fullHealth,
    health: fullHealth,
    feet,
    yaw,
    fall: 0,
    fellFrom: feet[1],
    armour: Math.round(commonHealth * armour),
    action: ZombieAction.rise,
    actionTicks: 0,
    hasHelmet: hasHelmet || armour > 0,
    hasLegs: true,
    legDamage: 0,
    next: NOWHERE,
    preyId: null,
    gotTo: feet,
    stuckTicks: 0,
    cooldown: 0,
    tricks: 0,
    frenzyTicks: 0,
    dash: [0, 0, 0],
    blockedTicks: 0,
  };
}

export function speedOf({ pace, hasLegs, frenzyTicks }: Zombie): number {
  const speed = frenzyTicks > 0 ? pace * FRENZY : pace;
  return hasLegs ? speed : Math.min(speed, CRAWL_SPEED);
}

export function sizeOf({ kind }: Pick<Zombie, "kind">): number {
  return ZOMBIE_TRAITS[kind].size;
}

export function begin(zombie: Zombie, action: ZombieAction): void {
  zombie.action = action;
  zombie.actionTicks = 0;
}
