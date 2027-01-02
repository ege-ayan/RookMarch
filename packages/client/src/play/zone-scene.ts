import type { FlatPlace } from "@rookmarch/shared/maps/game-map";
import { groundedAt, type Stage, strongholdSites, zoneSites } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { StrongholdKind } from "@rookmarch/shared/strongholds";
import type { Team } from "@rookmarch/shared/team";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { holderOf, isInZone, ZONE_LETTERS, ZONE_METRES, type ZoneState } from "@rookmarch/shared/zones";

import { STRONGHOLDS } from "../hud/stronghold-looks.ts";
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
/** The name of a zone hangs above its flag for whoever is far away, and lower for others, who have it in sight too. */
const SIGN = { lowest: 2.5, perMetre: 0.1, highest: 9 } as const;
/** Zones are what a match is about. Strongholds are signed only for those who are on their way there. */
const STRONGHOLD_SIGN_METRES = 170;

const TAG_LOOKS: Readonly<Record<Holder, TagLook>> = {
  [Holder.nobody]: TagLook.freeZone,
  [Holder.friends]: TagLook.ownZone,
  [Holder.enemies]: TagLook.enemyZone,
};

/** How it stands with everything that a match has a flag at. */
export type FlagStates = { zones: readonly ZoneState[]; strongholds: readonly ZoneState[] };

/** The middle of something on the ground, and what is all around it. */
export type Site = { place: Position; border: readonly Position[] };
type Flag = { name: string; kind: StrongholdKind | null; site: Site | undefined; state: ZoneState };

/** The zones and strongholds of a match as they are shown to somebody of a team. */
export class ZoneScene {
  #survey: { zones: readonly Site[]; strongholds: readonly Site[] } | null = null;
  #surveyIn = 0;
  readonly #raised = new Map<string, number>();

  /** The match is over, or takes place somewhere else. */
  forget(): void {
    this.#survey = null;
    this.#raised.clear();
  }

  /** `seconds` after the last time. */
  shown(stage: Stage, states: FlagStates, team: Team, seconds: number): ShownZone[] {
    if (states.zones.length + states.strongholds.length === 0) {
      return [];
    }
    this.#surveyIn -= seconds;
    if (this.#survey === null || this.#surveyIn <= 0) {
      this.#survey = {
        zones: surveyOf(stage, zoneSites(stage)),
        strongholds: surveyOf(stage, strongholdSites(stage)),
      };
      this.#surveyIn = SURVEY_SECONDS;
    }
    const { zones, strongholds } = this.#survey;
    const flags = [
      ...states.zones.map((state, index): Flag => {
        return { name: ZONE_LETTERS[index] ?? "", kind: null, site: zones[index], state };
      }),
      ...states.strongholds.flatMap((state, index): Flag[] => {
        const kind = stage.map.strongholds[index]?.kind;
        return kind === undefined ? [] : [{ name: STRONGHOLDS[kind].name, kind, site: strongholds[index], state }];
      }),
    ];
    const share = Math.min(1, seconds * EASING_PER_SECOND);
    return flags.map(({ name, kind, site, state }) => {
      const before = this.#raised.get(name) ?? state.raised;
      const raised = before + (state.raised - before) * share;
      this.#raised.set(name, raised);
      return {
        name,
        kind,
        ...(site ?? { place: [0, 0, 0], border: [] }),
        holder: holderFor(team, holderOf(state)),
        flag: state.flag,
        raised,
        isContested: state.isContested,
      };
    });
  }
}

/** The names over the zones, which show the way from anywhere. Inside of one it is not needed. */
export function zoneSigns(zones: readonly ShownZone[], eyes: Position): Tagged[] {
  return zones.flatMap(({ name, kind, place, holder }, index) => {
    const [x, y, z] = place;
    const metres = Math.hypot(x - eyes[0], z - eyes[2]);
    const isSigned = !isInZone(place, eyes) && (kind === null || metres < STRONGHOLD_SIGN_METRES);
    const above = Math.min(SIGN.highest, SIGN.lowest + metres * SIGN.perMetre);
    return isSigned
      ? [
          {
            id: FIRST_ZONE_ID - index,
            name: `${name} ${Math.round(metres)} m`,
            place: [x, y + above, z],
            look: TAG_LOOKS[holder],
          },
        ]
      : [];
  });
}

function surveyOf({ world }: Stage, middles: readonly Position[]): Site[] {
  return middles.map(([x, , z]) => siteAt(world, [x, z], ZONE_METRES.across));
}

export function siteAt(world: VoxelWorld, [x, z]: FlatPlace, metres: number): Site {
  return {
    place: groundedAt(world, [x, z]),
    border: Array.from({ length: BORDER_MARKS }, (_, index) => {
      const turn = (index / BORDER_MARKS) * Math.PI * 2;
      return groundedAt(world, [x + Math.sin(turn) * metres, z + Math.cos(turn) * metres]);
    }),
  };
}
