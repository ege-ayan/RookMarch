import { type Stage, zoneSites } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { Team } from "@rookmarch/shared/team";
import { holderOf, ZONE_POINT_TICKS, type ZoneState } from "@rookmarch/shared/zones";

import type { Fighter } from "./fighter.ts";
import { Flags } from "./flags.ts";

/** What a tick in the zones was worth. */
export type Yield = {
  /** Everybody who has just taken a zone for their team. */
  captors: readonly Fighter[];
  /** A team for each zone that has earned it a point. */
  earners: readonly Team[];
};

/** The places that both teams of a match want to hold. */
export class Zones {
  readonly #flags: Flags;

  constructor(stage: Stage) {
    this.#flags = new Flags(zoneSites(stage));
  }

  /** In the order of the map. The very same list until something changes. */
  get states(): readonly ZoneState[] {
    return this.#flags.states;
  }

  /** Whether a place is in one of them. */
  covers(place: Position): boolean {
    return this.#flags.covers(place);
  }

  step(fighters: readonly Fighter[], tick: number): Yield {
    const captors = this.#flags.step(fighters);
    const isPayday = tick % ZONE_POINT_TICKS === 0;
    return { captors, earners: isPayday ? this.states.map(holderOf).filter((team) => team !== null) : [] };
  }
}
