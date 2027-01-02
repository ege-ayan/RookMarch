import type { Title } from "@rookmarch/shared/honours";
import type { RosterEntry } from "@rookmarch/shared/protocol/server-message";
import { leaderOf, type Score, type Standings } from "@rookmarch/shared/standings";
import type { Team } from "@rookmarch/shared/team";
import type { JSX } from "preact";

import { TITLE_LOOKS } from "../honours/title-looks.ts";
import { EmblemIcon, Icon } from "../icons/icon.tsx";
import { clock } from "./clock.ts";
import { TEAM_CLASSES, TEAM_NAMES } from "./team-names.ts";

/** The one in the west first. */
export type Opponents = readonly [Team, Team];

type ScoreBarProps = { standings: Standings; teams: Opponents; secondsLeft: number };

/** The points of both teams and the time that is left. */
export function ScoreBar({
  standings: { points, goal },
  teams: [west, east],
  secondsLeft,
}: ScoreBarProps): JSX.Element {
  return (
    <p class="score-bar">
      <EmblemIcon team={west} />
      <output class={TEAM_CLASSES[west]} aria-label={`Points of the ${TEAM_NAMES[west]}`}>
        {points[west]}
      </output>
      <Way team={west} share={points[west] / goal} />
      <span role="timer" class="clock">
        {clock(secondsLeft)}
      </span>
      <Way team={east} share={points[east] / goal} />
      <output class={TEAM_CLASSES[east]} aria-label={`Points of the ${TEAM_NAMES[east]}`}>
        {points[east]}
      </output>
      <EmblemIcon team={east} />
    </p>
  );
}

/** How far a team has come to the points that win the match. */
function Way({ team, share }: { team: Team; share: number }): JSX.Element {
  return (
    <span class={`way ${TEAM_CLASSES[team]}`} aria-hidden="true">
      <i style={{ width: `${Math.min(1, share) * 100}%` }} />
    </span>
  );
}

type ScoreboardProps = {
  standings: Standings;
  teams: readonly Team[];
  players: readonly RosterEntry[];
  playerId: number;
};

/** What everyone has done in this match, the best first. */
export function Scoreboard({ standings, teams, players, playerId }: ScoreboardProps): JSX.Element {
  const scores = new Map(standings.scores.map((score) => [score.playerId, score]));
  return (
    <div class="scoreboard">
      {teams.map((team) => (
        <TeamTable
          key={team}
          team={team}
          points={standings.points[team]}
          rows={players
            .filter((player) => player.team === team)
            .map((player) => ({ player, score: scores.get(player.id) ?? NOTHING_YET }))
            .toSorted((one, other) => byDeeds(one.score, other.score))}
          playerId={playerId}
        />
      ))}
    </div>
  );
}

export type Deeds = Omit<Score, "playerId">;
type Row = { player: RosterEntry; score: Deeds };

export const NOTHING_YET: Deeds = { points: 0, kills: 0, deaths: 0, title: null };

/** The best first. */
export function byDeeds(one: Deeds, other: Deeds): number {
  return other.points - one.points || other.kills - one.kills || one.deaths - other.deaths;
}

type TeamTableProps = { team: Team; points: number; rows: readonly Row[]; playerId: number };

function TeamTable({ team, points, rows, playerId }: TeamTableProps): JSX.Element {
  return (
    <table>
      <caption class={TEAM_CLASSES[team]}>
        <EmblemIcon team={team} /> {TEAM_NAMES[team]} {points}
      </caption>
      <thead>
        <tr>
          <th scope="col">Name</th>
          <th scope="col">Points</th>
          <th scope="col">Kills</th>
          <th scope="col">Deaths</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ player, score }) => (
          <tr key={player.id} class={rowClass(player, playerId)}>
            <td>
              {player.name} {!player.isBot && <small class="human">Player</small>}{" "}
              {score.title !== null && <TitleSign title={score.title} />}
            </td>
            <td>{score.points}</td>
            <td>{score.kills}</td>
            <td>{score.deaths}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function TitleSign({ title }: { title: Title }): JSX.Element {
  const { name, icon } = TITLE_LOOKS[title];
  return (
    <small class="honour">
      <Icon outline={icon} name="" /> {name}
    </small>
  );
}

function rowClass({ id, isBot }: RosterEntry, playerId: number): string | undefined {
  if (id === playerId) {
    return "person self";
  }
  return isBot ? "bot" : "person";
}

type ResultProps = { standings: Standings; team: Team; secondsLeft: number };

/** How the match has ended for the player at this computer. */
export function Result({ standings, team, secondsLeft }: ResultProps): JSX.Element {
  return (
    <div class="result" role="status">
      <h1>{outcome(leaderOf(standings), team)}</h1>
      <p>Next match in {secondsLeft}</p>
    </div>
  );
}

function outcome(winner: Team | null, team: Team): string {
  if (winner === null) {
    return "Draw";
  }
  return winner === team ? "Victory" : "Defeat";
}
