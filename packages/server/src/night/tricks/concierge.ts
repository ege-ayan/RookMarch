import { directionOf } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { Omen } from "@rookmarch/shared/night/omens";
import { ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import type { Prey } from "../horde.ts";
import { begin, type Zombie } from "../zombie.ts";
import { recover } from "./play-moves.ts";
import { AS_USUAL, BUSY, DeedKind, type Surroundings, type Turn } from "./trick.ts";

/** He turns to his bell first, and his back with the keys to everybody else. */
const RINGING_TICKS = Math.round(TICKS_PER_SECOND * 1.4);
const DARK_TICKS = Math.round(TICKS_PER_SECOND * 3.5);
/** He lets the light come back before he strikes, so that a quick one can turn around. */
const WAITING_TICKS = DARK_TICKS - Math.round(TICKS_PER_SECOND * 0.3);
const REST_TICKS = TICKS_PER_SECOND * 8;
const BEHIND_METRES = 3;
/** With half of his health left he has the luggage brought. */
const PORTERS = 2;

/** Rings, and is behind somebody when the light comes back: behind whoever is furthest from all friends. */
export function playConcierge(zombie: Zombie, surroundings: Surroundings): Turn {
  if (zombie.action === ZombieAction.stunned) {
    return recover(zombie, surroundings);
  }
  if (zombie.action === ZombieAction.ring) {
    return ring(zombie, surroundings);
  }
  if (zombie.action === ZombieAction.freeze) {
    return wait(zombie, surroundings);
  }
  if (zombie.action !== ZombieAction.walk || surroundings.nearest === null) {
    return AS_USUAL;
  }
  if (zombie.tricks === 0 && zombie.health < zombie.fullHealth / 2) {
    zombie.tricks = 1;
    return { deeds: [{ kind: DeedKind.summon, zombie, count: PORTERS, of: ZombieKind.porter }], isBusy: false };
  }
  if (zombie.cooldown > 0) {
    return AS_USUAL;
  }
  begin(zombie, ZombieAction.ring);
  return BUSY;
}

function ring(zombie: Zombie, surroundings: Surroundings): Turn {
  const { nearest, face, settle } = surroundings;
  settle();
  if (nearest !== null) {
    face(awayFrom(zombie.feet, nearest.prey.feet));
  }
  return zombie.actionTicks < RINGING_TICKS ? BUSY : vanish(zombie, surroundings);
}

/** Stands behind his victim in the dark. */
function wait(zombie: Zombie, { nearest, face, settle }: Surroundings): Turn {
  settle();
  if (nearest !== null) {
    face(nearest.prey.feet);
  }
  if (zombie.actionTicks >= WAITING_TICKS) {
    begin(zombie, ZombieAction.walk);
    zombie.cooldown = REST_TICKS;
  }
  return BUSY;
}

function vanish(zombie: Zombie, surroundings: Surroundings): Turn {
  const victim = loneliest(surroundings.prey);
  const place = victim === null ? null : placeBehind(victim, surroundings);
  if (place !== null) {
    zombie.feet = place;
    zombie.fellFrom = place[1];
    zombie.gotTo = place;
  }
  begin(zombie, ZombieAction.freeze);
  return { deeds: [{ kind: DeedKind.omen, zombie, omen: Omen.darkness, ticks: DARK_TICKS }], isBusy: true };
}

/** Whoever has gone furthest from everybody else. */
function loneliest(prey: readonly Prey[]): Prey | null {
  const [first] = prey
    .map((one) => ({
      one,
      metres: Math.min(...prey.filter((other) => other !== one).map((other) => apart(one.feet, other.feet))),
    }))
    .toSorted((one, other) => other.metres - one.metres);
  return first?.one ?? null;
}

function placeBehind({ feet, yaw }: Prey, { groundUnder, isClear, beside }: Surroundings): Position | null {
  const [x, , z] = directionOf(yaw, 0);
  const behind: Position = [feet[0] - x * BEHIND_METRES, feet[1], feet[2] - z * BEHIND_METRES];
  const ground = groundUnder(behind);
  const isLevel = ground !== null && Math.abs(ground - feet[1]) < 1;
  return isLevel && isClear(feet, behind) ? [behind[0], ground, behind[2]] : beside(feet, BEHIND_METRES);
}

function awayFrom(feet: Position, from: Position): Position {
  return [feet[0] * 2 - from[0], feet[1], feet[2] * 2 - from[2]];
}

function apart(one: Position, other: Position): number {
  return Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]);
}
