import type { Position } from "@rookmarch/shared/movement/collision";
import { ZombieAction, type ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { CRAWL_SPEED, ZOMBIE_TRAITS } from "@rookmarch/shared/night/zombie-traits";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import { NOWHERE } from "./horde-grid.ts";

/** How long each thing takes that has an end. */
export const ACTION_TICKS = {
  rise: TICKS_PER_SECOND,
  /** Long enough to be seen coming even over a slow network. */
  windUp: TICKS_PER_SECOND / 2,
  swipe: Math.round(TICKS_PER_SECOND * 0.85),
  stagger: Math.round(TICKS_PER_SECOND * 0.3),
} as const;

/** How much faster a howl makes them. */
const FRENZY = 1.35;
/** What is left of its speed in barbed wire. */
const SNAGGED = 0.3;

/** One of the dead that is up. `Horde` moves it. */
export type Zombie = {
  /** From 0 to 255. Others get the same one after its end. */
  readonly id: number;
  readonly kind: ZombieKind;
  /** Metres per second. */
  readonly pace: number;
  readonly fullHealth: number;
  health: number;
  feet: Position;
  yaw: number;
  /** Metres per second, downwards. */
  fall: number;
  /** How high it was when it began to fall. */
  fellFrom: number;
  action: ZombieAction;
  /** How long it has been busy with that. */
  actionTicks: number;
  hasHelmet: boolean;
  hasLegs: boolean;
  /** What its legs have taken so far. */
  legDamage: number;
  /** The node that it goes to. */
  next: number;
  /** Whom it strikes at. */
  preyId: number | null;
  /** Whom it is after. */
  quarryId: number | null;
  /** The side of the world that it comes from, as a `Bearing`. */
  side: number;
  /** Where it keeps to on its way, from -1 on the left to 1 on the right. */
  lane: number;
  /** It has somebody right in front of it, and hurries as its kind can. */
  isLunging: boolean;
  /** Something holds on to it, and it hardly gets on. */
  isSnagged: boolean;
  /** Where it was when it last got on, and how long ago that was. */
  gotTo: Position;
  stuckTicks: number;
  /** Until it can do again what only its kind does. */
  cooldown: number;
  /** How often it has called others. */
  calls: number;
  /** For how long it burns, what a tick of that takes, and who has set it on fire. */
  burn: { ticks: number; damage: number; culpritId: number };
  /** How something throws it back, in metres per second. */
  shove: readonly [x: number, z: number];
  /** For so long it is faster than usual. */
  frenzyTicks: number;
  /** How it charges, in metres per second. */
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
  const { health, speed } = ZOMBIE_TRAITS[kind];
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
    action: ZombieAction.rise,
    actionTicks: 0,
    hasHelmet,
    hasLegs: true,
    legDamage: 0,
    next: NOWHERE,
    preyId: null,
    quarryId: null,
    side: 0,
    lane: 0,
    isLunging: false,
    isSnagged: false,
    gotTo: feet,
    stuckTicks: 0,
    cooldown: 0,
    calls: 0,
    burn: { ticks: 0, damage: 0, culpritId: -1 },
    shove: [0, 0],
    frenzyTicks: 0,
    dash: [0, 0, 0],
    blockedTicks: 0,
  };
}

export function speedOf({ kind, pace, hasLegs, isLunging, isSnagged, frenzyTicks }: Zombie): number {
  const lunge = isLunging ? ZOMBIE_TRAITS[kind].lunge : 1;
  const speed = pace * Math.max(lunge, frenzyTicks > 0 ? FRENZY : 1);
  const walked = hasLegs ? speed : Math.min(speed, CRAWL_SPEED);
  return isSnagged ? walked * SNAGGED : walked;
}

export function sizeOf({ kind }: Pick<Zombie, "kind">): number {
  return ZOMBIE_TRAITS[kind].size;
}

export function begin(zombie: Zombie, action: ZombieAction): void {
  zombie.action = action;
  zombie.actionTicks = 0;
}
