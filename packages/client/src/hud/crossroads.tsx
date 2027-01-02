import "./crossroads.css";

import type { ComponentChildren, JSX } from "preact";

import { Icon } from "../icons/icon.tsx";
import { PARTS, SUNRISE } from "../icons/stand-icons.ts";
import { FIND_ICONS } from "./find-icons.ts";
import type { HudChoice, HudFind } from "./stand-hud-state.ts";

type DecisionProps = {
  /** Which of the two things to decide it is, or null where there is only one. */
  step: 1 | 2 | null;
  title: string;
  /** How it is decided. */
  note: string;
  /** One item of a list for each. */
  children: ComponentChildren;
};

/** One of the things to decide on once a position has held, in place of what could be built there. */
function Decision({ step, title, note, children }: DecisionProps): JSX.Element {
  return (
    <section class="crossroads" aria-label={title}>
      <header>
        {step !== null && <span class="step">{step} of 2</span>}
        <h2>{title}</h2>
        <small>{note}</small>
      </header>
      <ul>{children}</ul>
    </section>
  );
}

/** What the player can choose from before they say where to go, each with its key. */
export function FindsOffered({ offer }: { offer: readonly HudFind[] }): JSX.Element {
  return (
    <Decision step={1} title="Take one with you" note="Yours until the stand is over">
      {offer.map(({ key, find, name, effect }) => (
        <li key={key} class="find">
          <Icon outline={FIND_ICONS[find]} name="" />
          <strong>
            <kbd>{key}</kbd> {name}
          </strong>
          <small>{effect}</small>
        </li>
      ))}
    </Decision>
  );
}

/** Where people can go from a position that has held, each with its key, what waits there and who wants it. */
export function Crossroads({ choices, isSecond }: { choices: readonly HudChoice[]; isSecond: boolean }): JSX.Element {
  return (
    <Decision step={isSecond ? 2 : null} title="Where next?" note="Most votes win">
      {choices.map((choice) => (
        <Road key={choice.key} choice={choice} />
      ))}
    </Decision>
  );
}

function Road({ choice }: { choice: HudChoice }): JSX.Element {
  const { key, name, road, condition, isHarder, boxes, voters, isOwn } = choice;
  return (
    <li class={isOwn ? "road own" : "road"}>
      <strong>
        <kbd>{key}</kbd> {name}
        {road === null ? (
          <span class="sun">
            <Icon outline={SUNRISE} name="" />
          </span>
        ) : (
          <span>
            <span class="bearing" style={{ rotate: `${road.turn}rad` }} /> {road.metres} m
          </span>
        )}
      </strong>
      <p>
        <span class={isHarder ? "harder" : ""}>{condition.name}.</span> <small>{condition.effect}</small>
      </p>
      {boxes > 0 && (
        <span class="gain">
          <Icon outline={PARTS} name="" /> {boxes} more {boxes === 1 ? "box" : "boxes"}
        </span>
      )}
      <span class="voters">
        {voters.map(({ id, name: voter, isSelf }) => (
          <span key={id} class={isSelf ? "self" : ""}>
            {isSelf ? "You" : voter}
          </span>
        ))}
        {voters.length === 0 && <small>Nobody yet</small>}
      </span>
    </li>
  );
}
