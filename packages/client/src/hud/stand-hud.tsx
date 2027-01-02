import "./stand.css";

import { DeviceKind } from "@rookmarch/shared/last-stand/devices";
import { Fate } from "@rookmarch/shared/last-stand/fate";
import { PUSHES_PER_NIGHT } from "@rookmarch/shared/last-stand/pushes";
import { StandPhase } from "@rookmarch/shared/last-stand/stand-state";
import type { JSX } from "preact";

import { Action } from "../controls/key-bindings.ts";
import { useKeyNames } from "../controls/key-names.ts";
import { Icon } from "../icons/icon.tsx";
import type { Outline } from "../icons/outline.ts";
import { BELL, FUEL_BARREL, PARTS, TRIPOD_GUN, WIRE } from "../icons/stand-icons.ts";
import type { HudDevice, HudTool, HudTools } from "../last-stand/builder.ts";
import { Crossroads, FindsOffered } from "./crossroads.tsx";
import { Lifeline } from "./lifeline.tsx";
import { Prompt } from "./prompt.tsx";
import { StandDown } from "./stand-down.tsx";
import type { Herald, HudStand } from "./stand-hud-state.ts";

/** With so many seconds left it is time to be in place. */
const SOON_SECONDS = 10;

/** How a last stand goes, and how everyone in it is doing. */
export function StandHud({ stand }: { stand: HudStand }): JSX.Element {
  const { phase, push, rushes, herald, defenders, offer, finds, choices, tools, isDown } = stand;
  const self = defenders.find(({ isSelf }) => isSelf);
  return (
    <>
      {isDown && <div class="bleeding" />}
      <StandBar stand={stand} />
      <Edges sides={stand.sides} />
      {/* The first rush of a push is the push itself. */}
      <Announcement key={`${phase} ${push} ${Math.max(1, rushes)}`} herald={herald} />
      <Crew defenders={defenders} />
      {tools !== null && !isDown && <Toolbar tools={tools} parts={stand.parts} isSmall={phase === StandPhase.push} />}
      {offer.length > 0 && <FindsOffered offer={offer} />}
      {choices.length > 0 && <Crossroads choices={choices} isSecond={finds.length > 0} />}
      {self !== undefined && isDown && <StandDown self={self} nearest={stand.nearest} />}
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
  const { phase, night, pushOfNight, position, condition, sides, overrun } = stand;
  const [label, seconds] = comingUp(stand);
  const isPushOver = phase === StandPhase.crossroads;
  return (
    <div class="stand-bar">
      <div class="night-of">
        <strong>Night {night}</strong>
        <span class="pushes" role="img" aria-label={`Push ${pushOfNight} of ${PUSHES_PER_NIGHT}`}>
          {Array.from({ length: PUSHES_PER_NIGHT }, (_, index) => (
            <i key={index} class={pushClass(index + 1, pushOfNight, isPushOver)} />
          ))}
        </span>
      </div>
      <p class={seconds <= SOON_SECONDS ? "next soon" : "next"}>
        {label}
        <output aria-label={label}>{seconds}</output>
      </p>
      <div>
        <strong>{position}</strong>
        <span class={condition === null ? "" : "harder"}>{condition?.name ?? "A quiet place"}</span>
      </div>
      <ul class="sides" aria-label="Where they come from">
        {sides.map(({ name, turn }) => (
          <li key={name}>
            <span class="bearing" style={{ rotate: `${turn}rad` }} /> <span class="name">{name}</span>
          </li>
        ))}
      </ul>
      {overrun > 0 && (
        <div class="overrun" role="alert">
          Nobody holds the {position}!
          <meter value={overrun} aria-label="Overrun" />
        </div>
      )}
    </div>
  );
}

function pushClass(number: number, current: number, isOver: boolean): string {
  if (number < current || (number === current && isOver)) {
    return "held-out";
  }
  return number === current ? "now" : "";
}

/** What everybody waits for, and for how many seconds more. */
function comingUp({ phase, secondsLeft, secondsToRush }: HudStand): [label: string, seconds: number] {
  switch (phase) {
    case StandPhase.preparation:
      return ["They come in", secondsLeft];
    case StandPhase.push:
      return secondsToRush === null ? ["Hold out for", secondsLeft] : ["Next rush in", secondsToRush];
    case StandPhase.crossroads:
      return ["Decide in", secondsLeft];
    case StandPhase.march:
      return ["Be there in", secondsLeft];
    case StandPhase.lost:
    case StandPhase.dawn:
      return ["The next stand in", secondsLeft];
  }
}

/** Marks at the edge of the small map, which turns with the player, for where the dead come from. */
function Edges({ sides }: Pick<HudStand, "sides">): JSX.Element {
  return (
    <div class="map-edges" aria-hidden="true">
      {sides.map(({ name, turn }) => {
        const [aside, ahead] = [Math.sin(turn), Math.cos(turn)];
        const reach = Math.max(Math.abs(aside), Math.abs(ahead));
        const isUpright = Math.abs(aside) > Math.abs(ahead);
        const style = { left: `${50 + (aside / reach) * 50}%`, top: `${50 - (ahead / reach) * 50}%` };
        return <i key={name} class={isUpright ? "upright" : ""} style={style} />;
      })}
    </div>
  );
}

const FATE_CLASSES: Readonly<Record<Fate, string>> = {
  [Fate.up]: "",
  [Fate.down]: "down",
  [Fate.dead]: "dead",
};

/** Everybody who holds out, under the small map. */
function Crew({ defenders }: Pick<HudStand, "defenders">): JSX.Element {
  return (
    <ul class="crew" aria-label="Who holds out">
      {defenders.map(({ id, name, isSelf, fate, seconds }) => (
        <li key={id} class={fate === Fate.up && isSelf ? "self" : FATE_CLASSES[fate]}>
          <span>{name}</span>
          {fate === Fate.down && (
            <>
              <small>Down {seconds}</small>
              <Lifeline seconds={seconds} />
            </>
          )}
          {fate === Fate.dead && <small>Back after this</small>}
        </li>
      ))}
    </ul>
  );
}

const DEVICE_ICONS: Readonly<Record<DeviceKind, Outline>> = {
  [DeviceKind.wire]: WIRE,
  [DeviceKind.machineGun]: TRIPOD_GUN,
  [DeviceKind.barrel]: FUEL_BARREL,
  [DeviceKind.bell]: BELL,
};

type ToolbarProps = {
  tools: HudTools;
  /** What everybody together has to build with. */
  parts: number;
  /** While the dead come, nobody has the time to read. */
  isSmall: boolean;
};

/** What can be set up, each with its key and how many parts it takes. */
function Toolbar({ tools: { offers, inHand }, parts, isSmall }: ToolbarProps): JSX.Element {
  const nameOf = useKeyNames();
  return (
    <div class={isSmall ? "toolbar small" : "toolbar"}>
      {inHand !== null && (
        <p role="status">
          <span class={inHand.hindrance === null ? "" : "hindered"}>{inHand.hindrance ?? inHand.effect}</span>
          <span>
            <kbd>{nameOf(Action.fire)}</kbd> Build
          </span>
          <span>
            <kbd>{nameOf(Action.reload)}</kbd> Turn
          </span>
          <span>
            <kbd>1</kbd> Gun back
          </span>
        </p>
      )}
      <div class="store-of-parts">
        <output aria-label="Parts to build with">
          <Icon outline={PARTS} name="" /> {parts}
        </output>
        {!isSmall && <small>parts for all</small>}
      </div>
      <ul aria-label="What can be built">
        {offers.map((offer) => (
          <ToolTile key={offer.key} tool={offer} isSmall={isSmall} />
        ))}
      </ul>
    </div>
  );
}

function ToolTile({ tool, isSmall }: { tool: HudTool; isSmall: boolean }): JSX.Element {
  const { kind, key, name, price, isAffordable, isInHand } = tool;
  return (
    <li class={[isInHand ? "chosen" : "", isAffordable ? "" : "too-dear"].join(" ").trim()}>
      <kbd>{key}</kbd>
      <Icon outline={DEVICE_ICONS[kind]} name={isSmall ? name : ""} />
      {!isSmall && name}
      <output aria-label="Parts">
        {!isSmall && "costs "}
        {price} <Icon outline={PARTS} name="" />
      </output>
    </li>
  );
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
