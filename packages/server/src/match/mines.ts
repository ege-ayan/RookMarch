import { Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Position } from "@rookmarch/shared/movement/collision";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import type { Fire } from "./field-work.ts";
import type { Combatant, Shooter } from "./projectiles.ts";

/** So many mines of one soldier lie there at a time. The oldest makes room for the next. */
const MOST_MINES = 3;
/** Whoever lays a mine has so long to get away from it. */
const ARMING_TICKS = TICKS_PER_SECOND * 1.5;
/** Metres. */
const TRIGGER = { across: 1.7, height: 1.4 } as const;
/** How high it jumps before it bursts. */
const JUMP_METRES = 1.1;

type Mine = { id: number; owner: Shooter; place: Position; armedAt: number };

/** The mines that wait for somebody. */
export class Mines {
  #mines: Mine[] = [];

  get all(): readonly Mine[] {
    return this.#mines;
  }

  lay(id: number, owner: Shooter, place: Position, tick: number): void {
    const own = this.#mines.filter((mine) => mine.owner.id === owner.id);
    const oldest = own.length >= MOST_MINES ? own[0] : undefined;
    this.#mines = [
      ...this.#mines.filter((mine) => mine !== oldest),
      { id, owner, place, armedAt: tick + ARMING_TICKS },
    ];
  }

  settle(onGround: (place: Position) => Position): void {
    this.#mines = this.#mines.map((mine) => ({ ...mine, place: onGround(mine.place) }));
  }

  /** Lets those burst that an enemy has come too near to. */
  step(tick: number, combatants: readonly Combatant[], { explodeFor }: Pick<Fire, "explodeFor">): void {
    const sprung = this.#mines.filter(({ armedAt, owner, place }) => {
      return armedAt <= tick && combatants.some((one) => one.team !== owner.team && isOver(place, one));
    });
    if (sprung.length > 0) {
      this.#mines = this.#mines.filter((mine) => !sprung.includes(mine));
      for (const { owner, place } of sprung) {
        explodeFor(owner, Weapon.mineBurst, [place[0], place[1] + JUMP_METRES, place[2]]);
      }
    }
  }
}

function isOver(place: Position, { feet: [x, y, z], isSheltered }: Combatant): boolean {
  const isNear = Math.hypot(place[0] - x, place[2] - z) < TRIGGER.across && Math.abs(place[1] - y) < TRIGGER.height;
  return isNear && !isSheltered;
}
