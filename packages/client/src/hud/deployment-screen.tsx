import { BASE_POINT } from "@rookmarch/shared/spawn-points";
import type { Team } from "@rookmarch/shared/team";
import { VehicleKind } from "@rookmarch/shared/vehicles/seats";
import type { VehicleModel } from "@rookmarch/shared/vehicles/vehicle-model";
import type { ComponentChildren, JSX } from "preact";

import { traitsOfVehicle } from "../armoury/traits.ts";
import { vehicleStory } from "../armoury/vehicle-stories.ts";
import { Action } from "../controls/key-bindings.ts";
import { useKeyNames } from "../controls/key-names.ts";
import { Icon } from "../icons/icon.tsx";
import { ON_FOOT } from "../icons/pixel-icons.ts";
import { Armament } from "../loadouts/armament.tsx";
import { SlotTiles } from "../loadouts/slot-tiles.tsx";
import { chosenName } from "../loadouts/slots.ts";
import { vehiclePicture } from "../pictures/pictures.ts";
import type { Settings } from "../settings/settings.ts";
import { fateOf } from "./death-card.tsx";
import { Departure } from "./departure.tsx";
import type { Kill } from "./hud-news.ts";
import type { HudChoice, HudDeployment, HudPoint } from "./hud-state.ts";
import { Manner } from "./kill-feed.tsx";
import { SpawnPoints } from "./spawn-points.tsx";
import { vehicleName } from "./vehicle-names.ts";

/** Where the choices of the player go. */
export type DeploymentDesk = {
  settings: Settings;
  onSettingsChange: (settings: Settings) => void;
  /** Takes the number of a choice, from 1. */
  onChoose: (number: number) => void;
  /** Takes the number of a place on the map. */
  onChoosePoint: (point: number) => void;
  onRespawn: () => void;
};

type DeploymentScreenProps = {
  deployment: HudDeployment;
  team: Team;
  desk: DeploymentDesk;
  /** Until the player may be in the battle, null when they are in it already. */
  seconds: number | null;
  /** How they died, null if they have not. */
  fate: Kill | null;
  /** How the match goes, which stands over the map. */
  children: ComponentChildren;
};

/** Around the map: who the player is, what they go into battle in, and what they have in their hands then. */
export function DeploymentScreen(props: DeploymentScreenProps): JSX.Element {
  const { deployment, desk, team, seconds, fate } = props;
  const { isBeginning, points, choices } = deployment;
  const { settings, onSettingsChange } = desk;
  const chosen = choices.find(({ isChosen }) => isChosen) ?? null;
  const model = chosen?.model ?? null;
  return (
    <div class="deployment-screen">
      <div class="standing">{props.children}</div>
      <div class="chart">
        <SpawnPoints points={points} team={team} onChoose={desk.onChoosePoint} />
        {seconds !== null && !isBeginning && fate !== null && (
          <p class="fate">
            <Fate kill={fate} />
          </p>
        )}
        <Legend />
      </div>
      <div class="kit">
        <h2>Who you are</h2>
        <SlotTiles team={team} kept={settings} onChange={onSettingsChange} />
        <h2>What you go in</h2>
        <ol class="choices" aria-label="Go into battle">
          {choices.map((choice, index) => (
            <Choice key={index} number={index + 1} choice={choice} onChoose={desk.onChoose} />
          ))}
        </ol>
      </div>
      <footer>
        {model !== null && <Strengths model={model} />}
        <div class="carried">
          <p>
            {model === null ? "You carry" : "You get out with"} <span>{chosenName(settings)}</span>
          </p>
          <Armament team={team} kept={settings} onChange={onSettingsChange} isInPlace />
        </div>
        {seconds === null ? (
          <Presence />
        ) : (
          <Departure isBeginning={isBeginning} seconds={seconds} onRespawn={desk.onRespawn}>
            {plan(chosen, chosenName(settings))},
            <br />
            {origin(points)}
          </Departure>
        )}
      </footer>
    </div>
  );
}

/** For somebody who looks at the map in the middle of the battle. */
function Presence(): JSX.Element {
  const key = useKeyNames();
  return (
    <div class="presence">
      <strong>You are in the battle</strong>
      <span>Choose a vehicle to leave the base in</span>
      <span>
        <kbd>{key(Action.map)}</kbd> Close the map
      </span>
    </div>
  );
}

function Legend(): JSX.Element {
  const key = useKeyNames();
  return (
    <p class="legend">
      <span class="friend">Friends</span>
      <span class="person">Real players</span>
      <span class="enemy">Enemies in sight</span>
      <span>
        <kbd>{key(Action.pointOut)}</kbd> Point out
      </span>
    </p>
  );
}

/** Whoever has chosen something that is not there yet goes on foot. */
function plan(chosen: HudChoice | null, loadout: string): string {
  if (chosen === null || chosen.model === null) {
    return `On foot, as ${loadout}`;
  }
  const name = vehicleName(chosen.model);
  return chosen.ready > 0 ? `In the ${name}, as ${loadout}` : `On foot until the ${name} is ready`;
}

function origin(points: readonly HudPoint[]): string {
  const point = points.find(({ isChosen }) => isChosen);
  if (point === undefined || point.number === BASE_POINT) {
    return "from the base";
  }
  return point.kind === null && !point.isFront ? `from zone ${point.name}` : `from the ${point.name}`;
}

/** How the player has died, in words and signs. */
export function Fate({ kill }: { kill: Kill }): JSX.Element {
  return (
    <>
      {fateOf(kill)} <Manner kill={kill} />
    </>
  );
}

type ChoiceProps = { number: number; choice: HudChoice; onChoose: (number: number) => void };

function Choice({ number, choice, onChoose }: ChoiceProps): JSX.Element {
  const { model, isChosen, ready } = choice;
  const classes = [model === null && "foot", ready === 0 && "away"];
  const name = model === null ? "On foot" : vehicleName(model);
  return (
    <li class={classes.filter(Boolean).join(" ")}>
      <button
        type="button"
        class="tile"
        aria-label={name}
        aria-pressed={isChosen}
        onClick={() => {
          onChoose(number);
        }}
      >
        <kbd>{number}</kbd>
        {model === null ? (
          <Icon outline={ON_FOOT} name="" />
        ) : (
          <img src={vehiclePicture(model)} alt={model.type === VehicleKind.tank ? "The tank" : "The aircraft"} />
        )}
        <strong>{name}</strong>
        <small>{model === null ? "From any open place" : stockOf(model, choice)}</small>
        {choice.total > 1 && ready > 1 && <span class="left">×{ready}</span>}
      </button>
    </li>
  );
}

/** What it is for as long as there is one, and else when there is. Everybody sees that a tank is one. */
function stockOf(model: VehicleModel, { ready, secondsToNext }: HudChoice): string {
  if (ready > 0) {
    return vehicleStory(model).role.replace(/ tank$/, "");
  }
  return secondsToNext === null ? "In the field" : `Ready in ${secondsToNext} s`;
}

/** How a vehicle does next to others of its kind. */
function Strengths({ model }: { model: VehicleModel }): JSX.Element {
  const traits = traitsOfVehicle(model).filter(({ share }) => share !== null);
  return (
    <div class="strengths">
      <figure>
        <img src={vehiclePicture(model)} alt="" />
        <figcaption>{vehicleName(model)}</figcaption>
      </figure>
      <dl>
        {traits.map(({ label, share }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              <meter min={0} max={1} value={share ?? 0}>
                {Math.round((share ?? 0) * 100)}%
              </meter>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
