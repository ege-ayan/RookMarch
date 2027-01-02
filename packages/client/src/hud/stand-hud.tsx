import "./stand.css";

import { Fate } from "@rookmarch/shared/last-stand/fate";
import { PUSHES_PER_NIGHT } from "@rookmarch/shared/last-stand/pushes";
import { StandPhase } from "@rookmarch/shared/last-stand/stand-state";
import type { JSX } from "preact";

import { Action } from "../controls/key-bindings.ts";
import { useKeyNames } from "../controls/key-names.ts";
import type { HudDevice, HudTools } from "../last-stand/builder.ts";
import { Crossroads } from "./crossroads.tsx";
import { FindsOffered } from "./finds.tsx";
import { Prompt } from "./prompt.tsx";
import type { Herald, HudDefender, HudStand } from "./stand-hud-state.ts";

/** How a last stand goes, and how everyone in it is doing. */
export function StandHud({ stand }: { stand: HudStand }): JSX.Element {
  const { phase, push, rushes, herald, defenders, offer, finds } = stand;
  const self = defenders.find(({ isSelf }) => isSelf);
  return (
    <>
      <StandBar stand={stand} />
      {/* The first rush of a push is the push itself. */}
      <Announcement key={`${phase} ${push} ${Math.max(1, rushes)} ${offer.length}`} herald={herald} />
      <Defenders defenders={defenders} finds={finds} />
      {stand.tools !== null && <Toolbar tools={stand.tools} />}
      {offer.length > 0 && <FindsOffered offer={offer} />}
      {stand.choices.length > 0 && <Crossroads choices={stand.choices} />}
      {self?.fate === Fate.down && <Bleeding self={self} />}
    </>
  );
}

function Announcement({ herald: { title, text } }: { herald: Herald }): JSX.Element {
  return (
    <p class="announcement">
      {title}
      {text !== null && <small>{text}</small>}
    </p>
  );
}

function StandBar({ stand }: { stand: HudStand }): JSX.Element {
  const { night, pushOfNight, position, condition, parts, sides, overrun } = stand;
  return (
    <div class="night-bar stand">
      <strong>
        {position}
        {condition !== null && `, ${condition}`}
      </strong>
      <p class="count">
        Night {night}, push {pushOfNight} of {PUSHES_PER_NIGHT}
      </p>
      <output aria-label="What comes next">{comingUp(stand)}</output>
      <output class="parts" aria-label="Parts to build with">
        {parts} {parts === 1 ? "part" : "parts"}
      </output>
      <ul class="sides" aria-label="Where they come from">
        {sides.map(({ name, turn }) => (
          <li key={name}>
            <span class="way" style={{ rotate: `${turn}rad` }} /> {name}
          </li>
        ))}
      </ul>
      {overrun > 0 && (
        <div class="overrun" role="alert">
          <p>Nobody holds the {position}!</p>
          <meter value={overrun} aria-label="Overrun" />
        </div>
      )}
    </div>
  );
}

function comingUp({ phase, secondsLeft, secondsToRush }: HudStand): string {
  switch (phase) {
    case StandPhase.preparation:
      return `They come in ${secondsLeft}`;
    case StandPhase.push:
      return secondsToRush === null ? `Hold out for ${secondsLeft}` : `Next rush in ${secondsToRush}`;
    case StandPhase.crossroads:
      return `Decide in ${secondsLeft}`;
    case StandPhase.march:
      return `Be there in ${secondsLeft}`;
    case StandPhase.lost:
    case StandPhase.dawn:
      return "";
  }
}

/** What can be set up, each with its key and how many parts it takes. */
function Toolbar({ tools: { offers, inHand } }: { tools: HudTools }): JSX.Element {
  const nameOf = useKeyNames();
  return (
    <div class={inHand === null ? "toolbar" : "toolbar open"}>
      {inHand !== null && (
        <p role="status" class={inHand.hindrance === null ? "" : "hindered"}>
          {inHand.hindrance ?? inHand.effect}
        </p>
      )}
      <ul aria-label="What can be built">
        {offers.map(({ key, name, price, isAffordable, isInHand }) => (
          <li key={key} class={toolClass({ isAffordable, isInHand })}>
            <kbd>{key}</kbd> {name} <output aria-label="Parts">{price}</output>
          </li>
        ))}
      </ul>
      {inHand !== null && (
        <p class="keys">
          <kbd>{nameOf(Action.fire)}</kbd> Build <kbd>{nameOf(Action.reload)}</kbd> Turn it
        </p>
      )}
    </div>
  );
}

function toolClass({ isAffordable, isInHand }: { isAffordable: boolean; isInHand: boolean }): string {
  return [isInHand ? "in-hand" : "", isAffordable ? "" : "too-dear"].join(" ").trim();
}

/** What the key does with something that stands within reach. */
export function DeviceHint({ device: { name, secondsToRing, partsBack } }: { device: HudDevice }): JSX.Element {
  return (
    <>
      {secondsToRing === 0 && <Prompt prompt={{ before: "Ring the", name, after: "" }} />}
      <Prompt isHeld prompt={{ before: "Take down:", name, after: `+${partsBack}` }}>
        {secondsToRing !== null && secondsToRing > 0 && <small>It can be rung again in {secondsToRing}</small>}
      </Prompt>
    </>
  );
}

function Defenders({ defenders, finds }: Pick<HudStand, "defenders" | "finds">): JSX.Element {
  return (
    <ul class="survivors defenders" aria-label="Who holds out">
      {defenders.map((defender, index) => (
        // Two people may have the same name.
        <li key={`${defender.name} ${index}`} class={classOf(defender)}>
          {defender.name}
          {defender.fate === Fate.down && ` is down, ${defender.seconds}`}
          {defender.isSelf && finds.length > 0 && <small>{finds.join(", ")}</small>}
        </li>
      ))}
    </ul>
  );
}

const FATE_CLASSES: Readonly<Record<Fate, string>> = {
  [Fate.up]: "",
  [Fate.down]: "down",
  [Fate.dead]: "dead",
};

function classOf({ isSelf, fate }: HudDefender): string {
  return fate === Fate.up && isSelf ? "self" : FATE_CLASSES[fate];
}

function Bleeding({ self: { seconds, revival, hasHope } }: { self: HudDefender }): JSX.Element {
  return (
    <div class="bleeding" role="status">
      <p>You are down</p>
      {revival > 0 ? (
        <progress value={revival} aria-label="Getting up" />
      ) : (
        <p class="countdown">
          {hasHope ? "Kill one of the dead to get up again" : "Hold out until somebody helps you"}: {seconds}
        </p>
      )}
    </div>
  );
}

type StandResultProps = { stand: HudStand; secondsLeft: number };

/** How a last stand has ended. */
export function StandResult({ stand, secondsLeft }: StandResultProps): JSX.Element {
  const { phase, held, position } = stand;
  const isHeld = phase === StandPhase.dawn;
  return (
    <div class="result" role="status">
      <h1>{isHeld ? "Dawn" : "Overrun"}</h1>
      <p>
        {counted(Math.floor(held / PUSHES_PER_NIGHT), "night")} and {counted(held, "push", "pushes")} held
      </p>
      <p>
        {isHeld ? `The ${position} has held until the sun rose` : `You got no further than the ${position}`}. The next
        stand begins in {secondsLeft}
      </p>
    </div>
  );
}

function counted(count: number, one: string, many = `${one}s`): string {
  return `${count === 0 ? "No" : count} ${count === 1 ? one : many}`;
}
