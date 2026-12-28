import type { Position } from "@rookmarch/shared/movement/collision";
import { Affliction, type Afflictions } from "@rookmarch/shared/night/afflictions";
import { ZombieAction, type ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { CRAWL_SPEED, ZOMBIE_TRAITS } from "@rookmarch/shared/night/zombie-traits";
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

/** How much faster a siren makes them, and how much slower the cold. */
const FRENZY = 1.35;
const CHILLED = 0.45;
/** One that has been cold for longer than this at a time is frozen to the ground. */
const FROZEN_TICKS = TICKS_PER_SECOND * 4;
const MOST_CHILL_TICKS = TICKS_PER_SECOND * 7;

/** One of the dead that is up. `Horde` moves it. */
export type Zombie = {
  /** From 0 to 255. Others get the same one after its end. */
  readonly id: number;
  readonly kind: ZombieKind;
  /** Metres per second. */
  pace: number;
  readonly usualPace: number;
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
  /** The number of what it does now among the moves of its kind, and of what it tries next. */
  move: number | null;
  nextMove: number;
  /** For so long it is cold, or twitches. */
  chillTicks: number;
  shockTicks: number;
  /** For how long it burns, what a tick of that takes, and who has set it on fire. */
  burn: { ticks: number; damage: number; culpritId: number };
  /** How something throws it back, in metres per second. */
  shove: readonly [x: number, z: number];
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
  const pace = speed * (0.88 + luck * 0.24);
  return {
    id,
    kind,
    pace,
    usualPace: pace,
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
    move: null,
    nextMove: 0,
    chillTicks: 0,
    shockTicks: 0,
    burn: { ticks: 0, damage: 0, culpritId: -1 },
    shove: [0, 0],
    frenzyTicks: 0,
    dash: [0, 0, 0],
    blockedTicks: 0,
  };
}

export function speedOf({ pace, hasLegs, frenzyTicks, chillTicks }: Zombie): number {
  const speed = pace * (frenzyTicks > 0 ? FRENZY : 1) * (chillTicks > 0 ? CHILLED : 1);
  return hasLegs ? speed : Math.min(speed, CRAWL_SPEED);
}

/** Whether it can do nothing at all, because of the cold or of lightning. */
export function isHeld({ shockTicks, chillTicks }: Zombie): boolean {
  return shockTicks > 0 || chillTicks > FROZEN_TICKS;
}

/** The cold gets into it, until it is frozen. */
export function cool(zombie: Zombie, ticks: number): void {
  zombie.chillTicks = Math.min(MOST_CHILL_TICKS, zombie.chillTicks + ticks);
}

/** What everybody can see is wrong with it. */
export function afflictionsOf({ burn, chillTicks, shockTicks }: Zombie): Afflictions {
  return (
    (burn.ticks > 0 ? Affliction.burn : 0) |
    (chillTicks > 0 ? Affliction.chill : 0) |
    (shockTicks > 0 ? Affliction.shock : 0)
  );
}

export function sizeOf({ kind }: Pick<Zombie, "kind">): number {
  return ZOMBIE_TRAITS[kind].size;
}

export function begin(zombie: Zombie, action: ZombieAction): void {
  zombie.action = action;
  zombie.actionTicks = 0;
}
