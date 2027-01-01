import "./stand.css";

import { LAST_PUSH } from "@rookmarch/shared/last-stand/pushes";
import { StandPhase } from "@rookmarch/shared/last-stand/stand-state";
import { Fate } from "@rookmarch/shared/night/night-state";
import type { JSX } from "preact";

import { clock } from "./clock.ts";
import { Announcement, Bleeding, FATE_CLASSES } from "./night-hud.tsx";
import type { HudDefender, HudStand } from "./stand-hud-state.ts";

/** How a last stand goes, and how everyone in it is doing. */
export function StandHud({ stand }: { stand: HudStand }): JSX.Element {
  const { phase, push, rushes, herald, overrun, position, defenders } = stand;
  const self = defenders.find(({ isSelf }) => isSelf);
  return (
    <>
      <StandBar stand={stand} />
      {/* The first rush of a push is the push itself. */}
      <Announcement key={`${phase} ${push} ${Math.max(1, rushes)}`} herald={herald} />
      {overrun > 0 && (
        <div class="overrun" role="alert">
          <p>Nobody holds the {position}!</p>
          <meter value={overrun} aria-label="Overrun" />
        </div>
      )}
      <Defenders defenders={defenders} />
      {self?.fate === Fate.down && <Bleeding self={self} isRevived={false} />}
    </>
  );
}

function StandBar({ stand }: { stand: HudStand }): JSX.Element {
  const { push, secondsToDawn, sides } = stand;
  return (
    <div class="night-bar">
      <strong>
        Push {push} of {LAST_PUSH}
      </strong>
      <time>Dawn in {clock(secondsToDawn)}</time>
      <output aria-label="What comes next">{comingUp(stand)}</output>
      <ul class="sides" aria-label="Where they come from">
        {sides.map(({ name, turn }) => (
          <li key={name}>
            <span class="way" style={{ rotate: `${turn}rad` }} /> {name}
          </li>
        ))}
      </ul>
    </div>
  );
}

function comingUp({ phase, secondsLeft, secondsToRush }: HudStand): string {
  if (phase !== StandPhase.push) {
    return `They come in ${secondsLeft}`;
  }
  return secondsToRush === null ? `Hold out for ${secondsLeft}` : `Next rush in ${secondsToRush}`;
}

function Defenders({ defenders }: Pick<HudStand, "defenders">): JSX.Element {
  return (
    <ul class="survivors defenders" aria-label="Who holds out">
      {defenders.map((defender, index) => (
        // Two people may have the same name.
        <li key={`${defender.name} ${index}`} class={classOf(defender)}>
          {defender.name}
          {defender.fate === Fate.down && ` is down, ${defender.seconds}`}
        </li>
      ))}
    </ul>
  );
}

function classOf({ isSelf, fate }: HudDefender): string {
  return fate === Fate.up && isSelf ? "self" : FATE_CLASSES[fate];
}

type StandResultProps = { stand: HudStand; secondsLeft: number };

/** How a last stand has ended. */
export function StandResult({ stand: { phase, push, position }, secondsLeft }: StandResultProps): JSX.Element {
  const isHeld = phase === StandPhase.dawn;
  return (
    <div class="result" role="status">
      <h1>{isHeld ? "Dawn" : "Overrun"}</h1>
      <p>
        {isHeld
          ? `The ${position} has held until the sun rose`
          : `The ${position} fell in push ${push} of ${LAST_PUSH}`}
        . The next night begins in {secondsLeft}
      </p>
    </div>
  );
}
