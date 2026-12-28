import { ARSENAL, Weapon } from "@rookmarch/shared/combat/arsenal";
import { directionOf, shortestTurn } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { isBoss, isHeavy, ZombieAction } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import type { Prey } from "../horde.ts";
import { begin, type Zombie } from "../zombie.ts";
import { breaches, charge, holesAhead, stamp } from "./charge.ts";
import { fly, leapTo } from "./flight.ts";
import { MOVES, type Move, MoveKind, ploughs } from "./moves.ts";
import { AS_USUAL, BUSY, type Deed, DeedKind, type Surroundings, type Turn } from "./trick.ts";

const STUNNED_TICKS = TICKS_PER_SECOND * 3;
/** While it walks it makes room for its head only so often. */
const PLOUGHS_EVERY = 12;
/** It does not charge at whoever stands so much higher or lower, in metres. */
const CHARGES_HEIGHT = 3;
/** With less than this share of its health left nothing holds a great one back any more. */
const RAGE = { below: 0.3, faster: 2, most: 5.6, restShare: 0.5 } as const;

/** When each thing happens, and when it is over. In ticks from its beginning. */
const TIMES = {
  aimed: 40,
  crouch: 33,
  slam: { lands: 60, over: 86 },
  breath: { from: 40, burnsEvery: 10, leavesEvery: 45, over: 150 },
  call: 72,
  sink: 50,
  cast: { done: 50, over: 70 },
  hurl: { done: 38, over: 62 },
} as const;

/** How wide its breath is to each side, in radians, and how near to it the first puddle lies, in metres. */
const BREATH = { halfAngle: 0.42, leavesFrom: 3 } as const;
/** How near to somebody it comes up again, and how hard it lands. */
const SINK_METRES = 4;
const LANDING_PUSH = 8;
/** Sets the places apart at which several puddles come down. */
const GOLDEN_TURN = 2.399_963;

/** What each of the moves looks like. */
const ACTIONS: Readonly<Record<MoveKind, readonly ZombieAction[]>> = {
  [MoveKind.charge]: [ZombieAction.stamp, ZombieAction.charge],
  [MoveKind.shoot]: [ZombieAction.aim],
  [MoveKind.pounce]: [ZombieAction.leap],
  [MoveKind.quake]: [ZombieAction.slam],
  [MoveKind.breathe]: [ZombieAction.breathe],
  [MoveKind.call]: [ZombieAction.howl],
  [MoveKind.sink]: [ZombieAction.sink],
  [MoveKind.mend]: [ZombieAction.cast],
  [MoveKind.spit]: [ZombieAction.hurl],
  [MoveKind.drum]: [ZombieAction.howl],
};

type MoveOf<Kind extends MoveKind> = Extract<Move, { kind: Kind }>;

/** Lets one of the dead do one thing after the other that its kind can. */
export function playMoves(zombie: Zombie, surroundings: Surroundings): Turn {
  const moves = MOVES[zombie.kind];
  if (moves === undefined) {
    return AS_USUAL;
  }
  if (isEnraged(zombie)) {
    zombie.pace = Math.max(zombie.pace, Math.min(RAGE.most, zombie.usualPace * RAGE.faster));
  }
  if (zombie.action === ZombieAction.stunned && isHeavy(zombie.kind)) {
    return recover(zombie, surroundings);
  }
  const move = zombie.move === null ? undefined : moves[zombie.move];
  if (move !== undefined && ACTIONS[move.kind].includes(zombie.action)) {
    return play(zombie, move, surroundings);
  }
  zombie.move = null;
  const isFree = zombie.action === ZombieAction.walk || zombie.action === ZombieAction.climb;
  return isFree ? choose(zombie, moves, surroundings) : AS_USUAL;
}

function isEnraged({ kind, health, fullHealth }: Zombie): boolean {
  return isBoss(kind) && health < fullHealth * RAGE.below;
}

function choose(zombie: Zombie, moves: readonly Move[], surroundings: Surroundings): Turn {
  const { nearest } = surroundings;
  // One that climbs would let go of the wall, and never get over it.
  if (zombie.action === ZombieAction.walk && zombie.cooldown === 0 && nearest !== null) {
    for (const offset of moves.keys()) {
      const index = (zombie.nextMove + offset) % moves.length;
      const move = moves[index];
      if (move !== undefined && isPossible(zombie, move, nearest, surroundings)) {
        begin(zombie, ACTIONS[move.kind][0] ?? ZombieAction.walk);
        zombie.move = index;
        zombie.nextMove = index + 1;
        return BUSY;
      }
    }
  }
  const isDue = ploughs(zombie.kind) && zombie.actionTicks % PLOUGHS_EVERY === 0;
  const isInTheWay = isDue && holesAhead(zombie).some(surroundings.isSolidAt);
  return { deeds: isInTheWay ? breaches(zombie) : [], isBusy: false };
}

function isPossible(
  zombie: Zombie,
  move: Move,
  { prey, metres }: { prey: Prey; metres: number },
  { sees }: Surroundings,
): boolean {
  if (metres < move.from || metres > move.to) {
    return false;
  }
  switch (move.kind) {
    case MoveKind.charge:
      return Math.abs(prey.feet[1] - zombie.feet[1]) < CHARGES_HEIGHT && (move.needsSight !== true || sees(prey));
    case MoveKind.shoot:
      return (move.needsPlates !== true || zombie.hasHelmet) && sees(prey);
    case MoveKind.pounce:
      return zombie.hasLegs && sees(prey);
    case MoveKind.breathe:
    case MoveKind.spit:
      return sees(prey);
    case MoveKind.sink:
    case MoveKind.quake:
    case MoveKind.call:
    case MoveKind.mend:
    case MoveKind.drum:
      return true;
  }
}

function play(zombie: Zombie, move: Move, surroundings: Surroundings): Turn {
  switch (move.kind) {
    case MoveKind.charge:
      return playCharge(zombie, move, surroundings);
    case MoveKind.shoot:
      return playShoot(zombie, move, surroundings);
    case MoveKind.pounce:
      return playPounce(zombie, move, surroundings);
    case MoveKind.breathe:
      return playBreathe(zombie, move, surroundings);
    case MoveKind.sink:
      return playSink(zombie, move, surroundings);
    case MoveKind.quake: {
      const { metres, damage, push } = move;
      return atTime(zombie, move, surroundings, TIMES.slam.lands, TIMES.slam.over, () => [
        { kind: DeedKind.quake, zombie, metres, damage, push },
      ]);
    }
    case MoveKind.call: {
      const { count, of } = move;
      return atTime(zombie, move, surroundings, TIMES.call, TIMES.call, () => [
        { kind: DeedKind.summon, zombie, count, of },
      ]);
    }
    case MoveKind.mend: {
      const { metres, share } = move;
      return atTime(zombie, move, surroundings, TIMES.cast.done, TIMES.cast.over, () => [
        { kind: DeedKind.mend, zombie, metres, share },
      ]);
    }
    case MoveKind.drum: {
      const { metres, rests } = move;
      return atTime(zombie, move, surroundings, TIMES.call, TIMES.call, () => [
        { kind: DeedKind.drum, zombie, metres, ticks: rests + TIMES.call },
      ]);
    }
    case MoveKind.spit:
      return atTime(zombie, move, surroundings, TIMES.hurl.done, TIMES.hurl.over, () => {
        return spitAt(zombie, move, surroundings.prey);
      });
  }
}

/** Stands still, does something at one moment, and goes on after another one. */
function atTime(
  zombie: Zombie,
  move: Move,
  { nearest, face, settle }: Surroundings,
  done: number,
  over: number,
  deeds: () => Deed[],
): Turn {
  settle();
  if (nearest !== null && zombie.actionTicks < done) {
    face(nearest.prey.feet);
  }
  const isDue = zombie.actionTicks === done;
  if (zombie.actionTicks >= over) {
    finish(zombie, move);
  }
  return { deeds: isDue ? deeds() : [], isBusy: true };
}

function finish(zombie: Zombie, { rests }: Move): void {
  if (zombie.action !== ZombieAction.stunned) {
    begin(zombie, ZombieAction.walk);
  }
  zombie.move = null;
  zombie.cooldown = Math.round(isEnraged(zombie) ? rests * RAGE.restShare : rests);
}

function playCharge(zombie: Zombie, move: Move, surroundings: Surroundings): Turn {
  if (zombie.action === ZombieAction.stamp) {
    stamp(zombie, surroundings);
    return BUSY;
  }
  const { deeds, isOver } = charge(zombie, surroundings);
  if (isOver) {
    finish(zombie, move);
  }
  return { deeds, isBusy: true };
}

function playShoot(zombie: Zombie, move: MoveOf<typeof MoveKind.shoot>, surroundings: Surroundings): Turn {
  const { nearest, face, settle } = surroundings;
  const { aims, weapon, count, strays } = move;
  settle();
  if (nearest !== null && zombie.actionTicks < aims) {
    face(nearest.prey.feet);
    // Where they were a moment ago, so that nobody is hit who keeps running.
    zombie.dash = zombie.actionTicks % Math.round(aims / 2) === 0 ? nearest.prey.feet : zombie.dash;
  }
  const isDue = zombie.actionTicks === aims;
  if (zombie.actionTicks >= aims + TIMES.aimed) {
    finish(zombie, move);
  }
  const target = zombie.dash;
  return { deeds: isDue ? [{ kind: DeedKind.shell, zombie, weapon, target, count, strays }] : [], isBusy: true };
}

function playPounce(zombie: Zombie, move: MoveOf<typeof MoveKind.pounce>, surroundings: Surroundings): Turn {
  const { nearest, face, settle } = surroundings;
  if (zombie.actionTicks < TIMES.crouch) {
    settle();
    if (nearest !== null) {
      face(nearest.prey.feet);
      zombie.dash = leapTo(zombie.feet, nearest.prey.feet);
    }
    return BUSY;
  }
  if (!fly(zombie, surroundings)) {
    return BUSY;
  }
  finish(zombie, move);
  const { metres, damage } = move;
  return { deeds: [{ kind: DeedKind.quake, zombie, metres, damage, push: LANDING_PUSH }], isBusy: true };
}

function playBreathe(zombie: Zombie, move: MoveOf<typeof MoveKind.breathe>, surroundings: Surroundings): Turn {
  const { nearest, face, settle } = surroundings;
  const { actionTicks } = zombie;
  settle();
  // It turns more slowly while it breathes, so that one can walk around it.
  if (nearest !== null && (actionTicks < TIMES.breath.from || actionTicks % 3 === 0)) {
    face(nearest.prey.feet);
  }
  if (actionTicks >= TIMES.breath.over) {
    finish(zombie, move);
  }
  if (actionTicks < TIMES.breath.from) {
    return BUSY;
  }
  const isBurning = actionTicks % TIMES.breath.burnsEvery === 0;
  const isLeaving = actionTicks % TIMES.breath.leavesEvery === 0;
  return {
    deeds: [
      ...(isBurning ? burntBy(zombie, move, surroundings) : []),
      ...(isLeaving ? [leftBy(zombie, move, surroundings)].filter((deed) => deed !== null) : []),
    ],
    isBusy: true,
  };
}

function burntBy(
  zombie: Zombie,
  { to, damage }: MoveOf<typeof MoveKind.breathe>,
  { prey, sees }: Surroundings,
): Deed[] {
  const [x, , z] = zombie.feet;
  return prey
    .filter((one) => {
      const [byX, byZ] = [one.feet[0] - x, one.feet[2] - z];
      const isAhead = Math.abs(shortestTurn(zombie.yaw, Math.atan2(-byX, -byZ))) < BREATH.halfAngle;
      return Math.hypot(byX, byZ) < to && isAhead && sees(one);
    })
    .map(({ id }) => ({ kind: DeedKind.maul, zombie, preyId: id, damage, push: null }));
}

/** Its breath leaves something on the ground, each time a little further away. */
function leftBy(
  zombie: Zombie,
  { leaves }: MoveOf<typeof MoveKind.breathe>,
  { groundUnder }: Surroundings,
): Deed | null {
  const { feet, yaw, actionTicks } = zombie;
  const [x, , z] = directionOf(yaw, 0);
  const metres = BREATH.leavesFrom * Math.round(actionTicks / TIMES.breath.leavesEvery);
  const place: Position = [feet[0] + x * metres, feet[1] + 1, feet[2] + z * metres];
  const ground = groundUnder(place);
  return ground === null
    ? null
    : { kind: DeedKind.spill, zombie, puddle: leaves, place: [place[0], ground, place[2]], inTicks: 0 };
}

function playSink(zombie: Zombie, move: Move, { nearest, beside, settle }: Surroundings): Turn {
  settle();
  if (zombie.actionTicks < TIMES.sink) {
    return BUSY;
  }
  const place = nearest === null ? null : beside(nearest.prey.feet, SINK_METRES);
  finish(zombie, move);
  if (place !== null) {
    zombie.feet = place;
    zombie.fellFrom = place[1];
    zombie.gotTo = place;
  }
  begin(zombie, ZombieAction.rise);
  return BUSY;
}

/** Lobs something at each of several people in turn, and around them. */
function spitAt(zombie: Zombie, move: MoveOf<typeof MoveKind.spit>, prey: readonly Prey[]): Deed[] {
  const { puddle, count, strays } = move;
  const speed = ARSENAL[Weapon.gob].muzzleSpeed;
  return Array.from({ length: count }, (_, index) => {
    const feet = prey[index % prey.length]?.feet ?? zombie.feet;
    const away = index < prey.length ? 0 : strays * Math.sqrt((index + 1) / count);
    const turn = (index + zombie.id) * GOLDEN_TURN;
    const place: Position = [feet[0] + Math.cos(turn) * away, feet[1], feet[2] + Math.sin(turn) * away];
    const metres = Math.hypot(place[0] - zombie.feet[0], place[2] - zombie.feet[2]);
    const inTicks = Math.round((metres / speed) * TICKS_PER_SECOND);
    return [
      { kind: DeedKind.shell, zombie, weapon: Weapon.gob, target: place, count: 1, strays: 0 },
      { kind: DeedKind.spill, zombie, puddle, place, inTicks },
    ] satisfies Deed[];
  }).flat();
}

function recover(zombie: Zombie, { settle }: Surroundings): Turn {
  settle();
  if (zombie.actionTicks >= STUNNED_TICKS) {
    begin(zombie, ZombieAction.walk);
  }
  return BUSY;
}
