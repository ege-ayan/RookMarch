import "./stand-result.css";

import { PUSHES_PER_NIGHT } from "@rookmarch/shared/last-stand/pushes";
import { StandPhase } from "@rookmarch/shared/last-stand/stand-state";
import type { Standings } from "@rookmarch/shared/standings";
import type { JSX } from "preact";

import { Icon } from "../icons/icon.tsx";
import { CHECK, CROSS } from "../icons/stand-icons.ts";
import { FIND_ICONS } from "./find-icons.ts";
import type { HudStand } from "./stand-hud-state.ts";
import { type Deeds, NOTHING_YET } from "./standings.tsx";

/** So many positions fit beside each other. */
const MOST_STOPS = 7;

type StandResultProps = { stand: HudStand; standings: Standings; secondsLeft: number };

/** How a last stand has ended, how far people got, and what each of them has done. */
export function StandResult({ stand, standings, secondsLeft }: StandResultProps): JSX.Element {
  const { phase, push, path } = stand;
  const isHeld = phase === StandPhase.dawn;
  // The push in which it was lost does not count.
  const pushes = isHeld ? push : push - 1;
  const nights = Math.floor(pushes / PUSHES_PER_NIGHT);
  const shown = path.slice(-MOST_STOPS);
  return (
    <div class="stand-result" role="status">
      <h1 class={isHeld ? "held-out" : ""}>{isHeld ? "Dawn" : "Overrun"}</h1>
      <p>
        {counted(pushes, "push", "pushes")} held{nights > 0 && `, and with them ${counted(nights, "night", "nights")}`}
      </p>
      <ol aria-label="Where you have been">
        {shown.map((name, index) => {
          const hasHeld = isHeld || index < shown.length - 1;
          return (
            // People may come back to a position.
            <li key={index} class={hasHeld ? "held-out" : ""}>
              <Icon outline={hasHeld ? CHECK : CROSS} name={hasHeld ? "Held" : "Lost"} />
              {name}
            </li>
          );
        })}
      </ol>
      <StandTable stand={stand} standings={standings} />
      <p class="countdown">The next stand begins in {secondsLeft}</p>
    </div>
  );
}

/** What everyone has done in a last stand. There are no points, as nobody plays against another. */
export function StandTable({ stand, standings }: Omit<StandResultProps, "secondsLeft">): JSX.Element {
  const deeds = new Map(standings.scores.map((score) => [score.playerId, score]));
  const rows = stand.defenders
    .map((defender) => ({ defender, score: deeds.get(defender.id) ?? NOTHING_YET }))
    .toSorted((one, other) => other.score.kills - one.score.kills || one.score.deaths - other.score.deaths);
  return (
    <table class="stand-table">
      <thead>
        <tr>
          <th scope="col">Who held out</th>
          <th scope="col">Kills</th>
          <th scope="col">Deaths</th>
          <th scope="col">Found</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ defender: { id, name, isSelf, finds }, score }, index) => (
          <tr key={id} class={isSelf ? "self" : ""}>
            <td>
              {name} <small>{rows.length > 1 && remarkOn(score, index === 0)}</small>
            </td>
            <td>{score.kills}</td>
            <td>{score.deaths}</td>
            <td class="finds">
              {finds.map(({ find, name: found }) => (
                <Icon key={find} outline={FIND_ICONS[find]} name={found} />
              ))}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function remarkOn({ kills, deaths }: Deeds, isFirst: boolean): string {
  if (isFirst && kills > 0) {
    return "Most kills";
  }
  return deaths === 0 ? "Never died" : "";
}

function counted(count: number, one: string, many: string): string {
  return `${count === 0 ? "No" : count} ${count === 1 ? one : many}`;
}
