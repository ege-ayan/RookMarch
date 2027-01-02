import { ARSENAL, type HandWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";
import { loaded } from "@rookmarch/shared/combat/firearm";
import type { StandDrop } from "@rookmarch/shared/last-stand/stand-state";
import type { Position } from "@rookmarch/shared/movement/collision";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import type { Battle } from "../match/battle.ts";

/** From the moment in which everybody hears of it until it is down. */
const FALLING_TICKS = TICKS_PER_SECOND * 6;
/** Whoever comes this near opens it, in metres. */
const REACH_METRES = 2.2;
/** What is in it: one weapon for so many people, which lie so far from each other, and so many parts. */
const WEAPON: HandWeapon = Weapon.flamethrower;
const PEOPLE_PER_WEAPON = 4;
const APART_METRES = 0.9;
export const PARTS_IN_A_DROP = 3;

/** The box that comes down on the way from one position to the next. */
export class Supplies {
  readonly #battle: Battle;
  #drop: StandDrop | null = null;
  #hasLanded = false;

  constructor(battle: Battle) {
    this.#battle = battle;
  }

  get drop(): StandDrop | null {
    return this.#drop;
  }

  send(place: Position): void {
    this.#drop = { place, landsAt: this.#battle.tick + FALLING_TICKS };
    this.#hasLanded = false;
  }

  /** Lets a tick pass. Tells where it has just come down, and whether somebody has just opened it. */
  step(): { landedAt: Position | null; isOpened: boolean } {
    const { tick, fighters } = this.#battle;
    if (this.#drop === null || tick < this.#drop.landsAt) {
      return { landedAt: null, isOpened: false };
    }
    const { place } = this.#drop;
    const landedAt = this.#hasLanded ? null : place;
    this.#hasLanded = true;
    const isOpened = fighters.some(({ isAlive, isDown, soldier }) => {
      const [x, y, z] = soldier.body.feet;
      return isAlive && !isDown && Math.hypot(x - place[0], y - place[1], z - place[2]) < REACH_METRES;
    });
    if (isOpened) {
      this.#open(place);
    }
    return { landedAt, isOpened };
  }

  #open([x, y, z]: Position): void {
    const { fighters } = this.#battle;
    for (let count = 0; count < fighters.length / PEOPLE_PER_WEAPON; count += 1) {
      const turn = count * 2.1;
      const place: Position = [x + Math.sin(turn) * APART_METRES, y + 0.1, z + Math.cos(turn) * APART_METRES];
      this.#battle.leave({ weapon: WEAPON, state: loaded(ARSENAL[WEAPON]) }, { place, yaw: turn });
    }
    for (const fighter of fighters) {
      if (fighter.isAlive) {
        fighter.resupply();
      }
    }
    this.#drop = null;
  }
}
