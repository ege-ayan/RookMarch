import type { Position } from "@rookmarch/shared/movement/collision";
import { Omen } from "@rookmarch/shared/night/omens";
import { ZombieAction } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import type { Prey } from "../horde.ts";
import { begin, type Zombie } from "../zombie.ts";
import { aimAt, charge } from "./charge.ts";
import { concentrate, isDisturbed } from "./memory.ts";
import { recover } from "./play-moves.ts";
import { AS_USUAL, BUSY, DeedKind, type Surroundings, type Turn } from "./trick.ts";

/** From how loud on she comes, where a shot is 1, a sprint 0.6 and a step 0.25. */
const HEARS = 0.5;
/** How fast she goes while she hears nothing, in metres per second. */
const LISTENING_PACE = 1.5;
/** She takes a breath before she rushes to where something was heard. */
const BREATH_TICKS = Math.round(TICKS_PER_SECOND * 0.7);
const REST_TICKS = TICKS_PER_SECOND * 2;
/** What she cannot rush to she goes under the floor for. */
const SINK = { ticks: Math.round(TICKS_PER_SECOND * 0.9), metres: 5 } as const;

const ARIA = {
  every: TICKS_PER_SECOND * 14,
  ticks: Math.round(TICKS_PER_SECOND * 3.4),
  metres: 17,
  damage: 4,
  hurtsEvery: TICKS_PER_SECOND / 2,
  /** Whoever hits her throat as hard as this stops her, as a share of her health. */
  share: 0.05,
} as const;

/** She has no eyes. Whoever stands still and holds their fire is not there. */
export function playSoprano(zombie: Zombie, surroundings: Surroundings): Turn {
  zombie.timer = Math.max(0, zombie.timer - 1);
  if (zombie.action === ZombieAction.stunned) {
    return recover(zombie, surroundings);
  }
  if (zombie.action === ZombieAction.sing) {
    return sing(zombie, surroundings);
  }
  if (zombie.action === ZombieAction.stamp || zombie.action === ZombieAction.charge) {
    return rush(zombie, surroundings);
  }
  if (zombie.action === ZombieAction.sink) {
    return dive(zombie, surroundings);
  }
  return zombie.action === ZombieAction.walk ? listen(zombie, surroundings) : AS_USUAL;
}

/** Straight to where something was heard, whether anybody is still there or not. */
function rush(zombie: Zombie, surroundings: Surroundings): Turn {
  if (zombie.action === ZombieAction.charge) {
    const { deeds, isOver } = charge(zombie, surroundings);
    zombie.cooldown = isOver ? REST_TICKS : 0;
    return { deeds, isBusy: true };
  }
  surroundings.settle();
  if (zombie.actionTicks >= BREATH_TICKS) {
    begin(zombie, ZombieAction.charge);
    zombie.blockedTicks = 0;
    zombie.preyId = null;
  }
  return BUSY;
}

function listen(zombie: Zombie, { prey, sees, face }: Surroundings): Turn {
  if (zombie.timer === 0 && prey.length > 0) {
    zombie.timer = ARIA.every;
    concentrate(zombie, ZombieAction.sing);
    return { deeds: [{ kind: DeedKind.omen, zombie, omen: Omen.highNote, ticks: ARIA.ticks }], isBusy: true };
  }
  const loudest = loudestOf(prey);
  zombie.pace = loudest === null ? LISTENING_PACE : zombie.usualPace;
  if (loudest === null || zombie.cooldown > 0) {
    return AS_USUAL;
  }
  face(loudest.feet);
  aimAt(zombie, loudest.feet);
  begin(zombie, sees(loudest) ? ZombieAction.stamp : ZombieAction.sink);
  zombie.goal = loudest.feet;
  return BUSY;
}

function loudestOf(prey: readonly Prey[]): Prey | null {
  const [first] = prey.filter(({ noise }) => noise >= HEARS).toSorted((one, other) => other.noise - one.noise);
  return first ?? null;
}

/** Everybody hears it who has no wall between them and her. */
function sing(zombie: Zombie, { prey, sees, settle }: Surroundings): Turn {
  settle();
  if (isDisturbed(zombie, ARIA.share)) {
    return BUSY;
  }
  if (zombie.actionTicks >= ARIA.ticks) {
    begin(zombie, ZombieAction.walk);
    return BUSY;
  }
  const isDue = zombie.actionTicks % ARIA.hurtsEvery === 0;
  const hearers = isDue ? prey.filter((one) => apart(zombie.feet, one.feet) < ARIA.metres && sees(one)) : [];
  const { damage } = ARIA;
  return {
    deeds: hearers.map(({ id }) => ({ kind: DeedKind.maul, zombie, preyId: id, damage, push: null })),
    isBusy: true,
  };
}

function dive(zombie: Zombie, { beside, settle }: Surroundings): Turn {
  settle();
  if (zombie.actionTicks >= SINK.ticks) {
    const place = beside(zombie.goal, SINK.metres);
    if (place !== null) {
      zombie.feet = place;
      zombie.fellFrom = place[1];
      zombie.gotTo = place;
    }
    zombie.cooldown = REST_TICKS;
    begin(zombie, ZombieAction.rise);
  }
  return BUSY;
}

function apart(one: Position, other: Position): number {
  return Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]);
}
