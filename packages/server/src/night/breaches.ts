import { type Breach, BreachKind } from "@rookmarch/shared/maps/game-map";
import { shortestTurn } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";

import type { Random } from "../bots/aim.ts";
import type { Horde, Prey } from "./horde.ts";
import type { HordeGrid } from "./horde-grid.ts";

/** In steps from the nearest person: any nearer would be unfair, and any further would leave people waiting. */
const NEAR = { least: 5, most: 38, atWorst: 80 } as const;
/** Nobody comes in on top of somebody, in metres. */
const CLEAR_METRES = 3.5;
/** If fewer than this are near enough, the nearest of all others are taken as well. */
const FEWEST = 4;
/** All around somebody in so many parts, of which each gets its turn. */
const SECTORS = 8;
/** What speaks for and against a way in. */
const WEIGHTS = {
  luck: 0.8,
  isStale: 1.5,
  isCrowdedSide: 0.55,
  perStep: 0.012,
  isInside: 0.8,
  isBehind: 0.35,
} as const;
/** Each choice wears off by this share with every other one. */
const FORGETS = 0.86;
/** Half of what somebody sees at once, in radians. */
const HALF_VIEW = 0.8;
const SEEN_METRES = 40;

type Wish = { comesInside: boolean; isLarge: boolean };

/** Where the dead come in: near people, from all sides, and hardly ever twice at the same place. */
export class Breaches {
  readonly #all: readonly { breach: Breach; node: number }[];
  readonly #horde: Horde;
  readonly #random: Random;
  /** How much each has been used lately, and each side of people. */
  readonly #worn: number[];
  readonly #sides: number[] = Array.from({ length: SECTORS }, () => 0);
  #turn = 0;

  constructor(breaches: readonly Breach[], grid: HordeGrid, horde: Horde, random: Random) {
    this.#all = breaches.map((breach) => ({ breach, node: grid.nodeAt(breach.feet) }));
    this.#horde = horde;
    this.#random = random;
    this.#worn = breaches.map(() => 0);
  }

  choose(prey: readonly Prey[], { comesInside, isLarge }: Wish): Breach | null {
    const victim = prey[this.#turn % Math.max(1, prey.length)];
    this.#turn += 1;
    if (victim === undefined) {
      return null;
    }
    const open = this.#all
      .map(({ breach, node }, index) => ({ breach, index, steps: this.#horde.stepsFrom(node) }))
      .filter(({ breach, steps }) => steps <= NEAR.atWorst && isClearOf(breach, prey, isLarge))
      .toSorted((one, other) => one.steps - other.steps);
    const near = open.filter(({ steps }) => steps >= NEAR.least && steps <= NEAR.most);
    const choice = near.length >= FEWEST ? near : open.slice(0, FEWEST);
    let [best, most]: [(typeof open)[number] | null, number] = [null, Number.NEGATIVE_INFINITY];
    for (const one of choice) {
      const { breach, index, steps } = one;
      const isInside = breach.kind !== BreachKind.window && breach.kind !== BreachKind.ground;
      const worth =
        this.#random() * WEIGHTS.luck -
        (this.#worn[index] ?? 0) * WEIGHTS.isStale -
        (this.#sides[sideOf(breach, victim)] ?? 0) * WEIGHTS.isCrowdedSide -
        steps * WEIGHTS.perStep +
        (comesInside && isInside ? WEIGHTS.isInside : 0) +
        (isInView(breach.feet, victim) ? 0 : WEIGHTS.isBehind);
      if (worth > most) {
        [best, most] = [one, worth];
      }
    }
    if (best !== null) {
      this.#remember(best.index, sideOf(best.breach, victim));
    }
    return best?.breach ?? null;
  }

  /** Whether somebody would see one come there. */
  isSeen(feet: Position, one: Prey): boolean {
    return isInView(feet, one);
  }

  #remember(index: number, side: number): void {
    for (const [at, worn] of this.#worn.entries()) {
      this.#worn[at] = worn * FORGETS + (at === index ? 1 : 0);
    }
    for (const [at, used] of this.#sides.entries()) {
      this.#sides[at] = used * FORGETS + (at === side ? 1 : 0);
    }
  }
}

function isClearOf({ feet }: Breach, prey: readonly Prey[], isLarge: boolean): boolean {
  const metres = isLarge ? CLEAR_METRES * 1.6 : CLEAR_METRES;
  return prey.every((one) => Math.hypot(one.feet[0] - feet[0], one.feet[1] - feet[1], one.feet[2] - feet[2]) > metres);
}

function sideOf({ feet }: Breach, { feet: from }: Prey): number {
  const turn = Math.atan2(feet[2] - from[2], feet[0] - from[0]) / (Math.PI * 2) + 1;
  return Math.floor(turn * SECTORS) % SECTORS;
}

function isInView(place: Position, { feet, yaw }: Prey): boolean {
  const [x, z] = [place[0] - feet[0], place[2] - feet[2]];
  return Math.hypot(x, z) < SEEN_METRES && Math.abs(shortestTurn(yaw, Math.atan2(-x, -z))) < HALF_VIEW;
}
