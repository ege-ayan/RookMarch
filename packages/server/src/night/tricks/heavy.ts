import { directionOf } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import { begin, sizeOf, type Zombie } from "../zombie.ts";
import { AS_USUAL, BUSY, type Deed, DeedKind, type Surroundings, type Turn } from "./trick.ts";

const TICK_SECONDS = 1 / TICKS_PER_SECOND;

/** It sees people through walls, as it does not care for them. Metres. */
const CHARGES = { from: 5, to: 20, height: 3 } as const;
const STAMPING_TICKS = TICKS_PER_SECOND;
/** After that it no longer turns, so that one can step aside. */
const AIMED_TICKS = Math.round(STAMPING_TICKS * 0.75);
const CHARGE = { metresPerSecond: 8.5, ticks: Math.round(TICKS_PER_SECOND * 2.4), damage: 45, reach: 0.95 } as const;
/** Metres per second. */
const THROWN = { aside: 8, up: 4.5 } as const;
const STUNNED_TICKS = TICKS_PER_SECOND * 3;
const REST_TICKS = { charge: TICKS_PER_SECOND * 6, shell: TICKS_PER_SECOND * 4 } as const;

/** A wall gives way after a few ticks. What does not until the last of these stops a charge. */
const BLOCKED = { breaksEvery: 5, stops: 26 } as const;
/** While it walks it makes room for its head only so often. */
const PLOUGHS_EVERY = 12;

/** Old Iron fires from here on, and stands still for that. */
const SHELL = { from: 9, to: 55, aims: Math.round(TICKS_PER_SECOND * 1.3), over: TICKS_PER_SECOND * 2 } as const;
/** With less than this share of its health left nothing holds it back any more. */
const RAGE = { below: 0.3, pace: 5.4 } as const;

/** Goes through walls to get at people. One of them also has a gun, as long as it wears its plates. */
export function playHeavy(zombie: Zombie, surroundings: Surroundings): Turn {
  if (zombie.kind === ZombieKind.oldIron && zombie.health < zombie.fullHealth * RAGE.below) {
    zombie.pace = RAGE.pace;
  }
  return ACTS[zombie.action]?.(zombie, surroundings) ?? AS_USUAL;
}

const ACTS: Readonly<Partial<Record<ZombieAction, (zombie: Zombie, surroundings: Surroundings) => Turn>>> = {
  [ZombieAction.walk]: choose,
  [ZombieAction.climb]: choose,
  [ZombieAction.stamp]: stamp,
  [ZombieAction.charge]: charge,
  [ZombieAction.stunned]: recover,
  [ZombieAction.aim]: shoot,
};

function choose(zombie: Zombie, { nearest, sees, isSolidAt }: Surroundings): Turn {
  const isReady = zombie.cooldown === 0 && nearest !== null;
  if (isReady && carriesGun(zombie) && nearest.metres > SHELL.from && nearest.metres < SHELL.to && sees(nearest.prey)) {
    begin(zombie, ZombieAction.aim);
    return BUSY;
  }
  const isLevel = nearest !== null && Math.abs(nearest.prey.feet[1] - zombie.feet[1]) < CHARGES.height;
  if (isReady && isLevel && nearest.metres > CHARGES.from && nearest.metres < CHARGES.to) {
    begin(zombie, ZombieAction.stamp);
    return BUSY;
  }
  const isDue = zombie.actionTicks % PLOUGHS_EVERY === 0;
  const isInTheWay = isDue && holesAhead(zombie).some(isSolidAt);
  return { deeds: isInTheWay ? breaches(zombie) : [], isBusy: false };
}

function carriesGun({ kind, hasHelmet }: Zombie): boolean {
  return kind === ZombieKind.oldIron && hasHelmet;
}

function stamp(zombie: Zombie, { nearest, face, settle }: Surroundings): Turn {
  settle();
  if (nearest !== null && zombie.actionTicks < AIMED_TICKS) {
    face(nearest.prey.feet);
    const [x, , z] = directionTo(zombie.feet, nearest.prey.feet);
    zombie.dash = [x * CHARGE.metresPerSecond, 0, z * CHARGE.metresPerSecond];
  }
  if (zombie.actionTicks >= STAMPING_TICKS) {
    begin(zombie, ZombieAction.charge);
    zombie.blockedTicks = 0;
    zombie.preyId = null;
  }
  return BUSY;
}

function charge(zombie: Zombie, { prey, shift, settle, face }: Surroundings): Turn {
  const [x, y, z] = zombie.feet;
  const [byX, , byZ] = zombie.dash;
  face([x + byX, y, z + byZ]);
  shift(byX * TICK_SECONDS, byZ * TICK_SECONDS);
  settle();
  const metres = Math.hypot(zombie.feet[0] - x, zombie.feet[2] - z);
  const isBlocked = metres < CHARGE.metresPerSecond * TICK_SECONDS * 0.4;
  zombie.blockedTicks = isBlocked ? zombie.blockedTicks + 1 : 0;
  const isStopped = zombie.blockedTicks > BLOCKED.stops;
  if (isStopped || zombie.actionTicks > CHARGE.ticks) {
    begin(zombie, isStopped ? ZombieAction.stunned : ZombieAction.walk);
    zombie.cooldown = REST_TICKS.charge;
    return BUSY;
  }
  const breaks = isBlocked && zombie.blockedTicks % BLOCKED.breaksEvery === 1 ? breaches(zombie) : [];
  const victim = prey.find(({ id, feet }) => {
    const isNear = Math.hypot(feet[0] - zombie.feet[0], feet[2] - zombie.feet[2]) < CHARGE.reach * sizeOf(zombie);
    // Whoever flies away from it is not hit again.
    return id !== zombie.preyId && isNear && Math.abs(feet[1] - zombie.feet[1]) < 2;
  });
  if (victim === undefined) {
    return { deeds: breaks, isBusy: true };
  }
  zombie.preyId = victim.id;
  const [awayX, , awayZ] = directionTo(zombie.feet, victim.feet);
  const push: Position = [awayX * THROWN.aside, THROWN.up, awayZ * THROWN.aside];
  const { damage } = CHARGE;
  return { deeds: [...breaks, { kind: DeedKind.maul, zombie, preyId: victim.id, damage, push }], isBusy: true };
}

function shoot(zombie: Zombie, { nearest, face, settle }: Surroundings): Turn {
  settle();
  if (nearest !== null && zombie.actionTicks < SHELL.aims) {
    face(nearest.prey.feet);
    // Where they were a moment ago, so that nobody is hit who keeps running.
    zombie.dash = zombie.actionTicks % (SHELL.aims / 2) < 1 ? nearest.prey.feet : zombie.dash;
  }
  if (zombie.actionTicks >= SHELL.over) {
    begin(zombie, ZombieAction.walk);
    zombie.cooldown = REST_TICKS.shell;
  }
  const isDue = zombie.actionTicks === SHELL.aims;
  return { deeds: isDue ? [{ kind: DeedKind.shell, zombie, target: zombie.dash }] : [], isBusy: true };
}

function recover(zombie: Zombie, { settle }: Surroundings): Turn {
  settle();
  if (zombie.actionTicks >= STUNNED_TICKS) {
    begin(zombie, ZombieAction.walk);
  }
  return BUSY;
}

/** Where a wall must give way for all of its body. */
function holesAhead(zombie: Zombie): Position[] {
  const { feet, yaw } = zombie;
  const size = sizeOf(zombie);
  const [x, , z] = directionOf(yaw, 0);
  const ahead = 0.65 * size;
  return [0.55, 1.1, 1.65].map((up) => [feet[0] + x * ahead, feet[1] + up * size, feet[2] + z * ahead]);
}

function breaches(zombie: Zombie): Deed[] {
  return holesAhead(zombie).map((place) => ({ kind: DeedKind.breach, zombie, place }));
}

function directionTo(from: Position, to: Position): Position {
  const [x, z] = [to[0] - from[0], to[2] - from[2]];
  const metres = Math.max(0.01, Math.hypot(x, z));
  return [x / metres, 0, z / metres];
}
