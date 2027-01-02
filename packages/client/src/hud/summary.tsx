import type { Medal } from "@rookmarch/shared/honours";
import type { RosterEntry } from "@rookmarch/shared/protocol/server-message";
import type { Standings } from "@rookmarch/shared/standings";
import type { JSX } from "preact";

import { MEDAL_LOOKS } from "../honours/medal-looks.ts";
import { Icon } from "../icons/icon.tsx";
import { byDeeds, type Deeds, NOTHING_YET } from "./standings.tsx";
import { TEAM_CLASSES } from "./team-names.ts";

type SummaryProps = {
  standings: Standings;
  players: readonly RosterEntry[];
  playerId: number;
  /** What the player has earned in this match. */
  medals: readonly Medal[];
};

/** Who was the best of all in a match, and what the player at this computer has done in it. */
export function Summary({ standings, players, playerId, medals }: SummaryProps): JSX.Element | null {
  const ranking = rankingOf(standings, players);
  const [best] = ranking;
  const place = ranking.findIndex(({ player }) => player.id === playerId);
  const self = ranking[place];
  if (best === undefined || self === undefined) {
    return null;
  }
  return (
    <div class="summary">
      <section aria-label="Player of the match">
        <small>Player of the match</small>
        <strong class={TEAM_CLASSES[best.player.team]}>{best === self ? "You" : best.player.name}</strong>
        <p>{deeds(best.score)}</p>
      </section>
      <section aria-label="Your match">
        <small>Your match</small>
        <strong>
          {ordinal(place + 1)} of {ranking.length}
        </strong>
        <p>{deeds(self.score)}</p>
      </section>
      {medals.length > 0 && <BestMoment medals={medals} />}
    </div>
  );
}

/** Everybody in a match, the best first. */
export function rankingOf(
  standings: Standings,
  players: readonly RosterEntry[],
): { player: RosterEntry; score: Deeds }[] {
  const scores = new Map(standings.scores.map((score) => [score.playerId, score]));
  return players
    .map((player) => ({ player, score: scores.get(player.id) ?? NOTHING_YET }))
    .toSorted((one, other) => byDeeds(one.score, other.score));
}

function BestMoment({ medals }: Pick<SummaryProps, "medals">): JSX.Element {
  const { name, blurb, icon } = MEDAL_LOOKS[rarestOf(medals)];
  return (
    <section aria-label="Your best moment">
      <small>{medals.length === 1 ? "Your medal" : `The best of your ${medals.length} medals`}</small>
      <strong>
        <Icon outline={icon} name="" /> {name}
      </strong>
      <p>{blurb}</p>
    </section>
  );
}

/** The last of the rarest, as people remember that one. */
export function rarestOf(medals: readonly Medal[]): Medal {
  return medals.reduce((best, medal) => (MEDAL_LOOKS[medal].tier >= MEDAL_LOOKS[best].tier ? medal : best));
}

function deeds({ points, kills, deaths }: Deeds): string {
  return `${counted(points, "point")}, ${counted(kills, "kill")}, ${counted(deaths, "death")}`;
}

function counted(number: number, what: string): string {
  return `${number} ${what}${number === 1 ? "" : "s"}`;
}

const ENDINGS: Readonly<Record<string, string>> = { one: "st", two: "nd", few: "rd", other: "th" };
const RULES = new Intl.PluralRules("en", { type: "ordinal" });

export function ordinal(place: number): string {
  return `${place}${ENDINGS[RULES.select(place)] ?? "th"}`;
}
