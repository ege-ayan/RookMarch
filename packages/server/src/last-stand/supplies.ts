import { ARSENAL, type HandWeapon } from "@rookmarch/shared/combat/arsenal";
import { loaded } from "@rookmarch/shared/combat/firearm";
import { dropOf } from "@rookmarch/shared/last-stand/pushes";
import type { StandDrop } from "@rookmarch/shared/last-stand/stand-state";
import type { Position } from "@rookmarch/shared/movement/collision";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import type { Battle } from "../match/battle.ts";

/** From the moment in which everybody hears of it until it is down. */
const FALLING_TICKS = TICKS_PER_SECOND * 6;
/** Whoever comes this near opens it, in metres. */
const REACH_METRES = 2.2;
/** One weapon for so many people. They lie so far from each other. */
const PEOPLE_PER_WEAPON = 4;
const APART_METRES = 0.9;

/** The box that comes down outside of the position after each push. Somebody has to go and get what is in it. */
export class Supplies {
  readonly #battle: Battle;
  #drop: StandDrop | null = null;
  #weapon: HandWeapon | null = null;
  #hasLanded = false;

  constructor(battle: Battle) {
    this.#battle = battle;
  }

  get drop(): StandDrop | null {
    return this.#drop;
  }

  /** Sends one. What nobody has fetched until then is gone. */
  send(place: Position, push: number): void {
    this.#drop = { place, landsAt: this.#battle.tick + FALLING_TICKS };
    this.#weapon = dropOf(push);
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
    const weapon = this.#weapon;
    for (let count = 0; weapon !== null && count < fighters.length / PEOPLE_PER_WEAPON; count += 1) {
      const turn = count * 2.1;
      const place: Position = [x + Math.sin(turn) * APART_METRES, y + 0.1, z + Math.cos(turn) * APART_METRES];
      this.#battle.leave({ weapon, state: loaded(ARSENAL[weapon]) }, { place, yaw: turn });
    }
    for (const fighter of fighters) {
      if (fighter.isAlive) {
        fighter.resupply();
      }
    }
    this.#drop = null;
  }
}
