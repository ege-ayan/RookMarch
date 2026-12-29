import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { bulletAlong } from "@rookmarch/shared/combat/bullet";
import type { Position } from "@rookmarch/shared/movement/collision";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import type { Fire } from "./field-work.ts";
import type { Shooter } from "./projectiles.ts";

/** How long it takes until aircraft have seen a signal, and how the bombs follow each other. */
const DELAY_TICKS = TICKS_PER_SECOND * 4;
const BOMBS = 8;
const BOMB_TICKS = TICKS_PER_SECOND / 5;
/** The bombs fall in a row, so many metres apart, and each a little beside it. */
const ROW = { metres: 5.5, strays: 2.2 } as const;
/** From how high they come, in metres, and how fast. */
const DROP = { metres: 90, speed: 80 } as const;

/** The bombs that somebody has called for with a signal. */
export class Strikes {
  #due: { at: number; caller: Shooter; from: Position }[] = [];

  /** Aircraft fly over the signal the way that its smoke was thrown. */
  order(caller: Shooter, signal: Position, tick: number): void {
    // Nobody has to agree on this turn, but it is the same for the same place.
    const turn = (signal[0] * 7.3 + signal[2] * 3.1) % Math.PI;
    const [alongX, alongZ] = [Math.cos(turn), Math.sin(turn)];
    for (let bomb = 0; bomb < BOMBS; bomb += 1) {
      const along = (bomb - (BOMBS - 1) / 2) * ROW.metres;
      const aside = (bomb % 2 === 0 ? 1 : -1) * ROW.strays;
      this.#due.push({
        at: tick + DELAY_TICKS + bomb * BOMB_TICKS,
        caller,
        from: [
          signal[0] + alongX * along - alongZ * aside,
          signal[1] + DROP.metres,
          signal[2] + alongZ * along + alongX * aside,
        ],
      });
    }
  }

  step(tick: number, { fireFor }: Pick<Fire, "fireFor">): void {
    const falling = this.#due.filter(({ at }) => at <= tick);
    if (falling.length > 0) {
      this.#due = this.#due.filter(({ at }) => at > tick);
      for (const { caller, from } of falling) {
        fireFor(caller, bulletAlong(Weapon.airStrike, from, [0, -1, 0], DROP.speed));
      }
    }
  }
}
