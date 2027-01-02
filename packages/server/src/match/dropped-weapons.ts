import { ARSENAL } from "@rookmarch/shared/combat/arsenal";
import {
  DROPPED_SECONDS,
  type DroppedWeapon,
  droppedInReach,
  MOST_DROPPED,
} from "@rookmarch/shared/combat/dropped-weapons";
import type { FoundWeapon } from "@rookmarch/shared/combat/soldier";
import type { Position } from "@rookmarch/shared/movement/collision";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import type { Fighter } from "./fighter.ts";

const LIFETIME_TICKS = TICKS_PER_SECOND * DROPPED_SECONDS;

type Dropped = DroppedWeapon & FoundWeapon & { until: number };

/** The weapons of the dead, and those that somebody has left in exchange for one. */
export class DroppedWeapons {
  /** The oldest first. Another list whenever anything has changed. */
  #weapons: readonly Dropped[] = [];

  get all(): readonly DroppedWeapon[] {
    return this.#weapons;
  }

  drop({ weapon, state }: FoundWeapon, place: Position, yaw: number, tick: number): void {
    const { magazine } = ARSENAL[weapon];
    // Whoever takes it gets something out of it, even if its owner had nothing left.
    const reserve = state.reserve === null ? null : Math.max(state.reserve, magazine);
    const dropped = { weapon, state: { ...state, reserve }, place, yaw, until: tick + LIFETIME_TICKS };
    this.#weapons = [...this.#weapons, dropped].slice(-MOST_DROPPED);
  }

  /** Lets somebody take the weapon at their feet, and leaves theirs there. */
  swap(fighter: Fighter, tick: number): void {
    const found = droppedInReach(fighter.soldier.body.feet, this.#weapons);
    const left = found === undefined ? undefined : fighter.exchange(found);
    if (found !== undefined && left !== found) {
      this.#weapons = this.#weapons.filter((one) => one !== found);
      if (left !== undefined && left !== null) {
        this.drop(left, found.place, found.yaw, tick);
      }
    }
  }

  settle(onGround: (place: Position) => Position): void {
    const settled = this.#weapons.map((one) => ({ ...one, place: onGround(one.place) }));
    if (settled.some(({ place }, index) => place[1] !== this.#weapons[index]?.place[1])) {
      this.#weapons = settled;
    }
  }

  step(tick: number): void {
    if (this.#weapons.some(({ until }) => until <= tick)) {
      this.#weapons = this.#weapons.filter(({ until }) => until > tick);
    }
  }
}
