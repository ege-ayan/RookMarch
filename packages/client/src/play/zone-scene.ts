import { groundedAt, type Stage, zoneSites } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { Team } from "@rookmarch/shared/team";
import { holderOf, isInZone, ZONE_LETTERS, ZONE_METRES, type ZoneState } from "@rookmarch/shared/zones";

import { Holder, holderFor } from "../scene/zones/holder.ts";
import { BORDER_MARKS, type ShownZone } from "../scene/zones/zones-view.ts";
import type { Tagged } from "./cast.ts";
import { TagLook } from "./name-tags.ts";

/** The ground may have changed after so many seconds. */
const SURVEY_SECONDS = 2;
/** The server tells how a flag stands several times a second. In between it moves on this quickly, as a share. */
const EASING_PER_SECOND = 9;
/** Signs have numbers below 0, as no player has. Those of stores and doors come before these. */
const FIRST_ZONE_ID = -200;
/** The letter of a zone hangs above its flag for whoever is far away, and lower for others, who have it in sight too. */
const SIGN = { lowest: 2.5, perMetre: 0.1, highest: 9 } as const;

const TAG_LOOKS: Readonly<Record<Holder, TagLook>> = {
  [Holder.nobody]: TagLook.freeZone,
  [Holder.friends]: TagLook.ownZone,
  [Holder.enemies]: TagLook.enemyZone,
};

type Survey = { places: readonly Position[]; borders: readonly (readonly Position[])[] };

/** The zones of a match as they are shown to somebody of a team. */
export class ZoneScene {
  #survey: Survey | null = null;
  #surveyIn = 0;
  #raised: readonly number[] = [];

  /** The match is over, or takes place somewhere else. */
  forget(): void {
    this.#survey = null;
    this.#raised = [];
  }

  /** `seconds` after the last time. */
  shown(stage: Stage, states: readonly ZoneState[], team: Team, seconds: number): ShownZone[] {
    if (states.length === 0) {
      return [];
    }
    this.#surveyIn -= seconds;
    if (this.#survey === null || this.#surveyIn <= 0) {
      this.#survey = surveyOf(stage);
      this.#surveyIn = SURVEY_SECONDS;
    }
    const { places, borders } = this.#survey;
    const share = Math.min(1, seconds * EASING_PER_SECOND);
    this.#raised = states.map(({ raised }, index) => {
      const before = this.#raised[index] ?? raised;
      return before + (raised - before) * share;
    });
    return states.map((state, index) => ({
      letter: ZONE_LETTERS[index] ?? "",
      place: places[index] ?? [0, 0, 0],
      border: borders[index] ?? [],
      holder: holderFor(team, holderOf(state)),
      flag: state.flag,
      raised: this.#raised[index] ?? state.raised,
    }));
  }
}

/** The letters over the zones, which show the way from anywhere. Inside of one it is not needed. */
export function zoneSigns(zones: readonly ShownZone[], eyes: Position): Tagged[] {
  return zones
    .filter(({ place }) => !isInZone(place, eyes))
    .map(({ letter, place: [x, y, z], holder }, index) => {
      const metres = Math.hypot(x - eyes[0], z - eyes[2]);
      return {
        id: FIRST_ZONE_ID - index,
        name: `${letter} ${Math.round(metres)} m`,
        place: [x, y + Math.min(SIGN.highest, SIGN.lowest + metres * SIGN.perMetre), z],
        look: TAG_LOOKS[holder],
      };
    });
}

function surveyOf(stage: Stage): Survey {
  const places = zoneSites(stage);
  const borders = places.map(([x, , z]) =>
    Array.from({ length: BORDER_MARKS }, (_, index) => {
      const turn = (index / BORDER_MARKS) * Math.PI * 2;
      const [away, aside] = [Math.sin(turn) * ZONE_METRES.across, Math.cos(turn) * ZONE_METRES.across];
      return groundedAt(stage.world, [x + away, z + aside]);
    }),
  );
  return { places: places.map(([x, , z]) => groundedAt(stage.world, [x, z])), borders };
}
