import { type Stage, strongholdSites } from "@rookmarch/shared/maps/stage";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { heldBy, StrongholdKind } from "@rookmarch/shared/strongholds";
import type { Team } from "@rookmarch/shared/team";
import type { ZoneState } from "@rookmarch/shared/zones";

import type { Fighter } from "./fighter.ts";
import { Flags } from "./flags.ts";

/** Whoever holds the radio mast hears this often where the enemies are. */
const NEWS_TICKS = TICKS_PER_SECOND * 15;

/** The places on the outskirts that help a whole team. */
export class Strongholds {
  readonly #kinds: readonly StrongholdKind[];
  readonly #flags: Flags;

  constructor(stage: Stage) {
    this.#kinds = stage.map.strongholds.map(({ kind }) => kind);
    this.#flags = new Flags(strongholdSites(stage));
  }

  /** In the order of the map. The very same list until something changes. */
  get states(): readonly ZoneState[] {
    return this.#flags.states;
  }

  heldBy(team: Team): ReadonlySet<StrongholdKind> {
    return heldBy(team, this.#kinds, this.states);
  }

  /** Lets a tick pass. Returns everybody who has just taken one, and who hears of enemies now. */
  step(fighters: readonly Fighter[], tick: number): { captors: Fighter[]; informed: Team | null } {
    const captors = this.#flags.step(fighters);
    const isTime = tick % NEWS_TICKS === 0;
    const listener = isTime ? fighters.find(({ team }) => this.heldBy(team).has(StrongholdKind.radioMast)) : undefined;
    return { captors, informed: listener?.team ?? null };
  }
}
