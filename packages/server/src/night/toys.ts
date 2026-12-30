import { Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Position } from "@rookmarch/shared/movement/collision";
import { type Toy, ToyKind } from "@rookmarch/shared/night/night-state";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import type { Battle } from "../match/battle.ts";
import type { Shooter } from "../match/projectiles.ts";
import type { Horde } from "./horde.ts";

const LASTS_TICKS: Readonly<Record<ToyKind, number>> = {
  [ToyKind.alarmClock]: TICKS_PER_SECOND * 7,
  [ToyKind.snowGlobe]: TICKS_PER_SECOND * 4,
};
/** How each of them ends. */
const ENDS: Readonly<Record<ToyKind, Weapon>> = {
  [ToyKind.alarmClock]: Weapon.clockwork,
  [ToyKind.snowGlobe]: Weapon.blizzard,
};
/** From how far a snow globe draws in the dead, and by how much in a tick. In metres. */
const DRAWS = { within: 9, metres: 7 / TICKS_PER_SECOND } as const;

/** What people have thrown that goes on for a while before it goes off. */
export class Toys {
  readonly #battle: Battle;
  readonly #horde: Horde;
  #going: readonly (Toy & { owner: Shooter })[] = [];

  constructor(battle: Battle, horde: Horde) {
    this.#battle = battle;
    this.#horde = horde;
  }

  get all(): Toy[] {
    return this.#going.map(({ kind, place, until }) => ({ kind, place, until }));
  }

  /** One has come to rest there. */
  begin(kind: ToyKind, place: Position, owner: Shooter): void {
    const ticks = LASTS_TICKS[kind];
    this.#going = [...this.#going, { kind, place, until: this.#battle.tick + ticks, owner }];
    if (kind === ToyKind.alarmClock) {
      this.#horde.lure(place, ticks);
    }
  }

  /** True when one has gone off. */
  step(): boolean {
    for (const { kind, place } of this.#going) {
      if (kind === ToyKind.snowGlobe) {
        this.#horde.draw(place, DRAWS.within, DRAWS.metres);
      }
    }
    const over = this.#going.filter(({ until }) => until <= this.#battle.tick);
    this.#going = over.length === 0 ? this.#going : this.#going.filter((toy) => !over.includes(toy));
    for (const {
      kind,
      place: [x, y, z],
      owner,
    } of over) {
      this.#battle.explodeFor(owner, ENDS[kind], [x, y + 0.5, z]);
    }
    return over.length > 0;
  }
}
