import { directionOf } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { ZombieAction } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import type { Prey } from "../horde.ts";
import { begin, sizeOf, type Zombie } from "../zombie.ts";
import { type Deed, DeedKind, type Surroundings } from "./trick.ts";

const TICK_SECONDS = 1 / TICKS_PER_SECOND;

const STAMPING_TICKS = TICKS_PER_SECOND;
/** After that it no longer turns, so that one can step aside. */
const AIMED_TICKS = Math.round(STAMPING_TICKS * 0.75);
const CHARGE = { metresPerSecond: 8.5, ticks: Math.round(TICKS_PER_SECOND * 2.4), damage: 45, reach: 0.95 } as const;
/** Metres per second. */
const THROWN = { aside: 8, up: 4.5 } as const;
/** A wall gives way after a few ticks. What does not until the last of these stops a charge. */
const BLOCKED = { breaksEvery: 5, stops: 26 } as const;

/** Scrapes the ground, and then runs. */
export function stamp(zombie: Zombie, { nearest, face, settle }: Surroundings): void {
  settle();
  if (nearest !== null && zombie.actionTicks < AIMED_TICKS) {
    face(nearest.prey.feet);
    aimAt(zombie, nearest.prey.feet);
  }
  if (zombie.actionTicks >= STAMPING_TICKS) {
    begin(zombie, ZombieAction.charge);
    zombie.blockedTicks = 0;
    zombie.preyId = null;
  }
}

/** Straight at a place, from where it stands. */
export function aimAt(zombie: Zombie, goal: Position): void {
  const [x, , z] = directionTo(zombie.feet, goal);
  zombie.dash = [x * CHARGE.metresPerSecond, 0, z * CHARGE.metresPerSecond];
}

/** Runs straight on. `isOver` once it is tired or something has stopped it. */
export function charge(zombie: Zombie, surroundings: Surroundings): { deeds: Deed[]; isOver: boolean } {
  const [x, y, z] = zombie.feet;
  const [byX, , byZ] = zombie.dash;
  surroundings.face([x + byX, y, z + byZ]);
  surroundings.shift(byX * TICK_SECONDS, byZ * TICK_SECONDS);
  surroundings.settle();
  const metres = Math.hypot(zombie.feet[0] - x, zombie.feet[2] - z);
  const isBlocked = metres < CHARGE.metresPerSecond * TICK_SECONDS * 0.4;
  zombie.blockedTicks = isBlocked ? zombie.blockedTicks + 1 : 0;
  const isStopped = zombie.blockedTicks > BLOCKED.stops;
  if (isStopped || zombie.actionTicks > CHARGE.ticks) {
    begin(zombie, isStopped ? ZombieAction.stunned : ZombieAction.walk);
    return { deeds: [], isOver: true };
  }
  const breaks = isBlocked && zombie.blockedTicks % BLOCKED.breaksEvery === 1 ? breaches(zombie) : [];
  const victim = surroundings.prey.find((prey) => isRunOver(zombie, prey));
  if (victim === undefined) {
    return { deeds: breaks, isOver: false };
  }
  zombie.preyId = victim.id;
  const [awayX, , awayZ] = directionTo(zombie.feet, victim.feet);
  const push: Position = [awayX * THROWN.aside, THROWN.up, awayZ * THROWN.aside];
  const { damage } = CHARGE;
  return { deeds: [...breaks, { kind: DeedKind.maul, zombie, preyId: victim.id, damage, push }], isOver: false };
}

/** Whoever flies away from it is not hit again. */
function isRunOver(zombie: Zombie, { id, feet }: Prey): boolean {
  const metres = Math.hypot(feet[0] - zombie.feet[0], feet[2] - zombie.feet[2]);
  return id !== zombie.preyId && metres < CHARGE.reach * sizeOf(zombie) && Math.abs(feet[1] - zombie.feet[1]) < 2;
}

/** Where a wall must give way for all of its body. */
export function holesAhead(zombie: Zombie): Position[] {
  const { feet, yaw } = zombie;
  const size = sizeOf(zombie);
  const [x, , z] = directionOf(yaw, 0);
  const ahead = 0.65 * size;
  return [0.55, 1.1, 1.65].map((up) => [feet[0] + x * ahead, feet[1] + up * size, feet[2] + z * ahead]);
}

export function breaches(zombie: Zombie): Deed[] {
  return holesAhead(zombie).map((place) => ({ kind: DeedKind.breach, zombie, place }));
}

function directionTo(from: Position, to: Position): Position {
  const [x, z] = [to[0] - from[0], to[2] - from[2]];
  const metres = Math.max(0.01, Math.hypot(x, z));
  return [x / metres, 0, z / metres];
}
