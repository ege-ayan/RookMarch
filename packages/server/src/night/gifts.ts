import type { Position } from "@rookmarch/shared/movement/collision";
import { Boon } from "@rookmarch/shared/night/boons";
import type { Gift } from "@rookmarch/shared/night/night-state";
import { isBoss, isHeavy, isSpecial, type ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import type { Random } from "../bots/aim.ts";

/** How likely it is that one of the dead has something on it. The large ones always have. */
const CHANCES = { common: 0.025, special: 0.09 } as const;
/** Ordinary ones leave nothing so soon after the last gift. */
const REST_TICKS = TICKS_PER_SECOND * 14;
const LASTS_TICKS = TICKS_PER_SECOND * 25;
/** Whoever comes this near takes it, in metres. */
const REACH = { aside: 1.4, up: 2 } as const;

/** Those that come by chance, the more useful ones more than once. */
const BY_CHANCE: readonly Boon[] = [
  Boon.fullLoad,
  Boon.fullLoad,
  Boon.sureShot,
  Boon.sureShot,
  Boon.doublePay,
  Boon.doublePay,
  Boon.quiet,
  Boon.goodAsNew,
  Boon.ironSkin,
  Boon.coldSnap,
  Boon.payday,
];

/** What some of the dead leave behind for whoever is quick. */
export class Gifts {
  readonly #random: Random;
  #lying: readonly Gift[] = [];
  #nextFrom = 0;

  constructor(random: Random) {
    this.#random = random;
  }

  get all(): readonly Gift[] {
    return this.#lying;
  }

  /** One of the dead has fallen there. True when it leaves something. */
  leave(kind: ZombieKind, place: Position, tick: number): boolean {
    const chance = isSpecial(kind) ? CHANCES.special : CHANCES.common;
    const isDue = isHeavy(kind) || (tick >= this.#nextFrom && this.#random() < chance);
    if (isDue) {
      const drawn = BY_CHANCE[Math.floor(this.#random() * BY_CHANCE.length)] ?? Boon.fullLoad;
      this.#lying = [...this.#lying, { kind: isBoss(kind) ? Boon.fullLoad : drawn, place, until: tick + LASTS_TICKS }];
      this.#nextFrom = tick + REST_TICKS;
    }
    return isDue;
  }

  /** What is taken by those who stand there now. `hasChanged` also when one has gone by itself. */
  take(feet: readonly Position[], tick: number): { taken: readonly Boon[]; hasChanged: boolean } {
    const isTaken = ({ place: [x, y, z] }: Gift): boolean =>
      feet.some((at) => Math.hypot(at[0] - x, at[2] - z) < REACH.aside && Math.abs(at[1] - y) < REACH.up);
    const taken = this.#lying.filter(isTaken);
    const left = this.#lying.filter((gift) => gift.until > tick && !taken.includes(gift));
    const hasChanged = left.length < this.#lying.length;
    this.#lying = hasChanged ? left : this.#lying;
    return { taken: taken.map(({ kind }) => kind), hasChanged };
  }
}
