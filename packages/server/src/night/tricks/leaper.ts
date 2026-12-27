import type { Position } from "@rookmarch/shared/movement/collision";
import { ZombieAction } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import type { Prey } from "../horde.ts";
import { begin, type Zombie } from "../zombie.ts";
import { AS_USUAL, BUSY, DeedKind, type Surroundings, type Turn } from "./trick.ts";

const TICK_SECONDS = 1 / TICKS_PER_SECOND;

/** Metres. */
const LEAPS = { from: 4, to: 13, catches: 1.4, height: 1.6 } as const;
/** It can be seen and heard to get ready. */
const CROUCH_TICKS = Math.round(TICKS_PER_SECOND * 0.55);
const FLIGHT = { metresPerSecond: 14, leastSeconds: 0.45, gravity: 14 } as const;
const REST_TICKS = { missed: TICKS_PER_SECOND * 3, caught: TICKS_PER_SECOND * 7 } as const;

/** Someone alone shakes it off after a while, and so does at last everybody else. */
const HOLDS_TICKS = { alone: TICKS_PER_SECOND * 3, together: TICKS_PER_SECOND * 8 } as const;
const BITE = { damage: 5, everyTicks: TICKS_PER_SECOND / 2 } as const;
/** It kneels on them, a little off their middle. */
const ASTRIDE_METRES = 0.35;

/** Jumps at people from afar and holds them down. */
export function playLeaper(zombie: Zombie, surroundings: Surroundings): Turn {
  if (zombie.action === ZombieAction.pin) {
    return hold(zombie, surroundings);
  }
  if (zombie.action === ZombieAction.leap && zombie.actionTicks >= CROUCH_TICKS) {
    return fly(zombie, surroundings);
  }
  const isReady = zombie.action === ZombieAction.leap || isTempted(zombie, surroundings);
  return isReady ? crouch(zombie, surroundings) : AS_USUAL;
}

function isTempted({ action, cooldown, hasLegs }: Zombie, { nearest, sees }: Surroundings): boolean {
  const isAble = action === ZombieAction.walk && cooldown === 0 && hasLegs;
  return isAble && nearest !== null && nearest.metres > LEAPS.from && nearest.metres < LEAPS.to && sees(nearest.prey);
}

function crouch(zombie: Zombie, { nearest, face, settle }: Surroundings): Turn {
  settle();
  if (zombie.action !== ZombieAction.leap) {
    begin(zombie, ZombieAction.leap);
  }
  if (nearest !== null) {
    face(nearest.prey.feet);
    zombie.dash = leapTo(zombie.feet, nearest.prey.feet);
  }
  return BUSY;
}

/** The speed with which to jump so as to come down there. */
function leapTo(from: Position, to: Position): Position {
  const [x, y, z] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const seconds = Math.max(FLIGHT.leastSeconds, Math.hypot(x, z) / FLIGHT.metresPerSecond);
  return [x / seconds, y / seconds + (FLIGHT.gravity * seconds) / 2, z / seconds];
}

function fly(zombie: Zombie, { prey, isClear, groundUnder }: Surroundings): Turn {
  const [x, y, z] = zombie.feet;
  const [byX, byY, byZ] = zombie.dash;
  const to: Position = [x + byX * TICK_SECONDS, y + byY * TICK_SECONDS, z + byZ * TICK_SECONDS];
  const isFree = isClear(zombie.feet, to) && groundUnder(to) !== null;
  const place: Position = isFree ? to : [x, to[1], z];
  zombie.dash = [isFree ? byX : 0, byY - FLIGHT.gravity * TICK_SECONDS, isFree ? byZ : 0];
  zombie.fellFrom = place[1];
  const floor = groundUnder(place) ?? y;
  zombie.feet = [place[0], Math.max(floor, place[1]), place[2]];
  const caught = prey.find(({ feet }) => isUnder(zombie.feet, feet));
  if (caught !== undefined) {
    begin(zombie, ZombieAction.pin);
    zombie.preyId = caught.id;
  } else if (byY < 0 && place[1] <= floor) {
    begin(zombie, ZombieAction.walk);
    zombie.cooldown = REST_TICKS.missed;
  }
  return BUSY;
}

function isUnder(feet: Position, victim: Position): boolean {
  const metres = Math.hypot(feet[0] - victim[0], feet[2] - victim[2]);
  return metres < LEAPS.catches && Math.abs(feet[1] - victim[1]) < LEAPS.height;
}

function hold(zombie: Zombie, { prey, groundUnder }: Surroundings): Turn {
  const victim = prey.find(({ id }) => id === zombie.preyId);
  const patience = prey.length > 1 ? HOLDS_TICKS.together : HOLDS_TICKS.alone;
  if (victim === undefined || zombie.actionTicks > patience) {
    begin(zombie, ZombieAction.stagger);
    zombie.cooldown = REST_TICKS.caught;
    zombie.preyId = null;
    return BUSY;
  }
  zombie.feet = astride(zombie, victim, groundUnder);
  const isDue = zombie.actionTicks % BITE.everyTicks === 0;
  const bite = { kind: DeedKind.maul, zombie, preyId: victim.id, damage: BITE.damage, push: null } as const;
  return { deeds: isDue ? [bite] : [], isBusy: true };
}

function astride({ yaw }: Zombie, { feet: [x, y, z] }: Prey, groundUnder: Surroundings["groundUnder"]): Position {
  const place: Position = [x + Math.sin(yaw) * ASTRIDE_METRES, y, z + Math.cos(yaw) * ASTRIDE_METRES];
  return groundUnder(place) === null ? [x, y, z] : place;
}
