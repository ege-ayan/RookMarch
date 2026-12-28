import { Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { Lying } from "@rookmarch/shared/night/night-state";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import type { Battle } from "../match/battle.ts";
import type { Shooter } from "../match/projectiles.ts";
import type { Horde } from "./horde.ts";

const RINGS_TICKS = TICKS_PER_SECOND * 7;

/** Alarm clocks that ring until they go off for good. */
export class Clocks {
  readonly #battle: Battle;
  readonly #horde: Horde;
  #ringing: readonly (Lying & { owner: Shooter })[] = [];

  constructor(battle: Battle, horde: Horde) {
    this.#battle = battle;
    this.#horde = horde;
  }

  get all(): Lying[] {
    return this.#ringing.map(({ place, until }) => ({ place, until }));
  }

  /** One has come to rest there. */
  ring(place: Position, owner: Shooter): void {
    this.#ringing = [...this.#ringing, { place, until: this.#battle.tick + RINGS_TICKS, owner }];
    this.#horde.lure(place, RINGS_TICKS);
  }

  /** True when one has gone off. */
  step(): boolean {
    const over = this.#ringing.filter(({ until }) => until <= this.#battle.tick);
    this.#ringing = over.length === 0 ? this.#ringing : this.#ringing.filter((clock) => !over.includes(clock));
    for (const {
      place: [x, y, z],
      owner,
    } of over) {
      this.#battle.explodeFor(owner, Weapon.clockwork, [x, y + 0.5, z]);
    }
    return over.length > 0;
  }
}
