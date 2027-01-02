import { PUSHES_PER_NIGHT } from "@rookmarch/shared/last-stand/pushes";
import { StandPhase } from "@rookmarch/shared/last-stand/stand-state";
import { mapOf } from "@rookmarch/shared/maps/maps";
import { teamsOf } from "@rookmarch/shared/maps/stage";
import type { PlanNews } from "@rookmarch/shared/protocol/room-messages";
import { isAgainstTheDead, ROOM_FOR } from "@rookmarch/shared/rules";
import type { Standings } from "@rookmarch/shared/standings";
import type { ComponentChildren, JSX } from "preact";

import { clock } from "../hud/clock.ts";
import { FIND_ICONS } from "../hud/find-icons.ts";
import type { HudState } from "../hud/hud-state.ts";
import type { HudNight } from "../hud/night-hud-state.ts";
import type { HudStand } from "../hud/stand-hud-state.ts";
import { ScoreBar } from "../hud/standings.tsx";
import { STRONGHOLDS } from "../hud/stronghold-looks.ts";
import { ordinal, rankingOf } from "../hud/summary.tsx";
import { ZoneSign } from "../hud/zone-bar.tsx";
import type { HudZone } from "../hud/zone-hud-state.ts";
import { Icon } from "../icons/icon.tsx";
import type { Lineup } from "../play/match.ts";
import { MODE_NAMES } from "../room/plan-names.ts";
import { Holder } from "../scene/zones/holder.ts";

type MatchCardProps = {
  plan: PlanNews;
  lineup: Lineup;
  hud: HudState | null;
  standings: Standings | null;
  /** Whatever can be done about it. */
  children: ComponentChildren;
};

/** How the match goes, for whoever looks up from it. */
export function MatchCard({ plan, lineup, hud, standings, children }: MatchCardProps): JSX.Element {
  const { mode } = plan.settings;
  const people = plan.members.filter(({ name }) => name !== null).length;
  const isTogether = isAgainstTheDead(mode);
  return (
    <section class="card" aria-label="The match">
      <header>
        <h2>
          {MODE_NAMES[mode]} on {mapOf(lineup.map).name}
        </h2>
        <span>{isTogether ? `${people} of ${ROOM_FOR[mode]} people` : `First to ${standings?.goal ?? ""}`}</span>
      </header>
      {!isTogether && standings !== null && (
        <ScoreBar standings={standings} teams={teamsOf(mapOf(lineup.map))} secondsLeft={hud?.secondsLeft ?? 0} />
      )}
      {!isTogether && hud !== null && hud.zones !== null && <Ground zones={hud.zones.zones} />}
      {hud !== null && hud.stand !== null && <Stand stand={hud.stand} />}
      {hud !== null && hud.night !== null && <Night night={hud.night} />}
      {!isTogether && standings !== null && <OwnDeeds standings={standings} lineup={lineup} />}
      {children}
    </section>
  );
}

const OWNERS: Readonly<Record<Holder, string>> = {
  [Holder.nobody]: "Free",
  [Holder.friends]: "Yours",
  [Holder.enemies]: "Theirs",
};

/** Who holds what, and what that is good for. */
function Ground({ zones }: { zones: readonly HudZone[] }): JSX.Element {
  return (
    <>
      <ul class="held">
        {zones
          .filter(({ kind }) => kind === null)
          .map((zone) => (
            <li key={zone.name}>
              <ZoneSign zone={zone} />
              {OWNERS[zone.holder]}
            </li>
          ))}
      </ul>
      <ul class="held strongholds">
        {zones.map(
          (zone) =>
            zone.kind !== null && (
              <li key={zone.name}>
                <ZoneSign zone={zone} />
                <span>
                  {zone.name}, {OWNERS[zone.holder].toLowerCase()}
                  <small>{STRONGHOLDS[zone.kind].effect}</small>
                </span>
              </li>
            ),
        )}
      </ul>
    </>
  );
}

function OwnDeeds({ standings, lineup }: { standings: Standings; lineup: Lineup }): JSX.Element | null {
  const ranking = rankingOf(standings, lineup.players);
  const place = ranking.findIndex(({ player }) => player.id === lineup.playerId);
  const score = ranking[place]?.score;
  return score === undefined ? null : (
    <Figures
      of={[
        [ordinal(place + 1), `of ${ranking.length}`],
        [score.points, "points"],
        [score.kills, "kills"],
        [score.deaths, "deaths"],
      ]}
    />
  );
}

/** What the time that is left is for. */
const DEADLINES: Readonly<Record<StandPhase, string>> = {
  [StandPhase.preparation]: "until they come",
  [StandPhase.push]: "until it holds",
  [StandPhase.crossroads]: "to decide",
  [StandPhase.march]: "to get there",
  [StandPhase.lost]: "until the next one",
  [StandPhase.dawn]: "until the next one",
};

function Stand({ stand }: { stand: HudStand }): JSX.Element {
  const { phase, push, night, pushOfNight, position, condition, finds, secondsLeft } = stand;
  const isHeld = phase === StandPhase.crossroads || phase === StandPhase.dawn;
  return (
    <>
      <Figures
        of={[
          [night, "night"],
          [`${pushOfNight} of ${PUSHES_PER_NIGHT}`, "push"],
          [isHeld ? push : push - 1, "pushes held"],
          [clock(secondsLeft), DEADLINES[phase]],
        ]}
      />
      <p class="position">
        <strong>{position}</strong>
        {condition !== null && (
          <span>
            {condition.name}: {condition.effect}
          </span>
        )}
      </p>
      {finds.length > 0 && (
        <section>
          <h3>What you have found</h3>
          <ul class="held strongholds">
            {finds.map(({ find, name, effect }) => (
              <li key={name}>
                <Icon outline={FIND_ICONS[find]} name="" />
                <span>
                  {name}
                  <small>{effect}</small>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function Night({ night: { wave, survivors } }: { night: HudNight }): JSX.Element {
  const self = survivors.find(({ isSelf }) => isSelf);
  return (
    <Figures
      of={[
        [wave, "wave"],
        [self?.points ?? 0, "points"],
      ]}
    />
  );
}

/** Numbers side by side, each with what it counts. */
function Figures({ of }: { of: readonly (readonly [number | string, string])[] }): JSX.Element {
  return (
    <dl class="figures">
      {of.map(([value, name]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
