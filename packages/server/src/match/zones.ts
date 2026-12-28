import { type Stage, zoneSites } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { Team } from "@rookmarch/shared/team";
import { Seat } from "@rookmarch/shared/vehicles/seats";
import { FREE_ZONE, holderOf, isInZone, stepZone, ZONE_POINT_TICKS, type ZoneState } from "@rookmarch/shared/zones";

import type { Fighter } from "./fighter.ts";

/** What a tick in the zones was worth. */
export type Yield = {
  /** Everybody who has just taken a zone for their team. */
  captors: readonly Fighter[];
  /** A team for each zone that has earned it a point. */
  earners: readonly Team[];
};

/** The places that both teams of a match want to hold. */
export class Zones {
  readonly #middles: readonly Position[];
  #states: readonly ZoneState[];

  constructor(stage: Stage) {
    this.#middles = zoneSites(stage);
    this.#states = this.#middles.map(() => FREE_ZONE);
  }

  /** In the order of the map. The very same list until something changes. */
  get states(): readonly ZoneState[] {
    return this.#states;
  }

  /** Whether a place is in one of them. */
  covers(place: Position): boolean {
    return this.#middles.some((middle) => isInZone(middle, place));
  }

  step(fighters: readonly Fighter[], tick: number): Yield {
    // Whoever fires a gun that stands in a zone is there too, but no tank or aircraft can hold one.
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
    const isPayday = tick % ZONE_POINT_TICKS === 0;
    return { captors, earners: isPayday ? states.map(holderOf).filter((team) => team !== null) : [] };
  }
}

function crowdsOf(fighters: readonly Fighter[]): Map<Team, number> {
  const crowds = new Map<Team, number>();
  for (const { team } of fighters) {
    crowds.set(team, (crowds.get(team) ?? 0) + 1);
  }
  return crowds;
}
