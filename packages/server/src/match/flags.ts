import type { Position } from "@rookmarch/shared/movement/collision";
import type { Team } from "@rookmarch/shared/team";
import { Seat } from "@rookmarch/shared/vehicles/seats";
import { FREE_ZONE, isInZone, stepZone, type ZoneState } from "@rookmarch/shared/zones";

import type { Fighter } from "./fighter.ts";

/** Places with a flag, which belong to the team that has raised its own there. */
export class Flags {
  readonly #middles: readonly Position[];
  #states: readonly ZoneState[];

  constructor(middles: readonly Position[]) {
    this.#middles = middles;
    this.#states = middles.map(() => FREE_ZONE);
  }

  /** In the order of the places. The very same list until something changes. */
  get states(): readonly ZoneState[] {
    return this.#states;
  }

  /** Whether a place is in the reach of one of them. */
  covers(place: Position): boolean {
    return this.#middles.some((middle) => isInZone(middle, place));
  }

  /** Lets a tick pass. Returns everybody who has just taken one for their team. */
  step(fighters: readonly Fighter[]): Fighter[] {
    // Whoever fires a gun that stands there counts too, but no tank or aircraft can hold a place.
    const present = fighters.filter(({ isAlive, isDown, berth }) => {
      return isAlive && !isDown && (berth === null || berth.seat === Seat.gun);
    });
    const captors: Fighter[] = [];
    const states = this.#states.map((before, index) => {
      const middle = this.#middles[index];
      const inside = present.filter(({ soldier }) => middle !== undefined && isInZone(middle, soldier.body.feet));
      const after = stepZone(before, crowdsOf(inside));
      if (after.isHeld && !before.isHeld) {
        captors.push(...inside);
      }
      return after;
    });
    if (states.some((state, index) => state !== this.#states[index])) {
      this.#states = states;
    }
    return captors;
  }
}

function crowdsOf(fighters: readonly Fighter[]): Map<Team, number> {
  const crowds = new Map<Team, number>();
  for (const { team } of fighters) {
    crowds.set(team, (crowds.get(team) ?? 0) + 1);
  }
  return crowds;
}
