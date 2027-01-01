import type { Team } from "@rookmarch/shared/team";
import { VehicleKind } from "@rookmarch/shared/vehicles/seats";
import type { VehicleModel } from "@rookmarch/shared/vehicles/vehicle-model";
import type { ComponentChildren, JSX } from "preact";

import { traitsOfVehicle } from "../armoury/traits.ts";
import { vehicleStory } from "../armoury/vehicle-stories.ts";
import { Action } from "../controls/key-bindings.ts";
import { useKeyNames } from "../controls/key-names.ts";
import { EmblemIcon, Icon } from "../icons/icon.tsx";
import { ON_FOOT } from "../icons/pixel-icons.ts";
import { vehicleOutline } from "../icons/vehicle-outlines.ts";
import type { HudOrder } from "../orders/first-orders.ts";
import { OrderCard } from "../orders/order-card.tsx";
import { vehiclePicture } from "../pictures/pictures.ts";
import type { Settings } from "../settings/settings.ts";
import { fateOf } from "./death-card.tsx";
import { Departure } from "./departure.tsx";
import type { Kill } from "./hud-news.ts";
import type { HudChoice, HudDeployment, HudPoint } from "./hud-state.ts";
import { Manner } from "./kill-feed.tsx";
import { SlotPicker } from "./slot-picker.tsx";
import { SpawnPoints } from "./spawn-points.tsx";
import { TEAM_NAMES } from "./team-names.ts";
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
  order: HudOrder | null;
};

/** Beside the map: everything that the player can go into battle in. */
export function DeploymentScreen(props: DeploymentScreenProps): JSX.Element {
  const { deployment, desk, team, seconds, fate, order } = props;
  const { isBeginning, points, choices } = deployment;
  const { settings, onSettingsChange } = desk;
  const key = useKeyNames();
  return (
    <>
      <SpawnPoints points={points} team={team} onChoose={desk.onChoosePoint} />
      <div class="deployment-screen">
        <header>
          <h1>
            <EmblemIcon team={team} /> {TEAM_NAMES[team]}
          </h1>
          <p>{seconds !== null && !isBeginning && fate !== null ? <Fate kill={fate} /> : adviceOn(points)}</p>
        </header>
        <ol class="choices" aria-label="Go into battle">
          {choices.map((choice, index) => (
            <Choice key={index} number={index + 1} choice={choice} onChoose={desk.onChoose}>
              {choice.model === null ? (
                <SlotPicker
                  team={team}
                  kept={settings}
                  onChoose={(chosenSlot) => {
                    onSettingsChange({ ...settings, chosenSlot });
                  }}
                />
              ) : (
                <VehicleCard model={choice.model} choice={choice} />
              )}
            </Choice>
          ))}
        </ol>
        <footer>
          {seconds !== null && <Departure isBeginning={isBeginning} seconds={seconds} onRespawn={desk.onRespawn} />}
          {seconds !== null && order !== null && <OrderCard order={order} />}
          <p class="legend">
            <span class="friend">Friends</span>
            <span class="person">Real players</span>
            <span class="enemy">Enemies in sight</span>
            {seconds === null && (
              <span>
                <kbd>{key(Action.map)}</kbd> Close the map
              </span>
            )}
            <span>
              <kbd>{key(Action.pointOut)}</kbd> Point out to your team
            </span>
          </p>
        </footer>
      </div>
    </>
  );
}

function adviceOn(points: readonly HudPoint[]): string {
  return points.length > 1 ? "Choose where on the map to come in, and in what" : "Choose how to go into battle";
}

/** How the player has died, in words and signs. */
export function Fate({ kill }: { kill: Kill }): JSX.Element {
  return (
    <>
      {fateOf(kill)} <Manner kill={kill} />
    </>
  );
}

type ChoiceProps = {
  number: number;
  choice: HudChoice;
  onChoose: (number: number) => void;
  children: ComponentChildren;
};

function Choice({ number, choice, onChoose, children }: ChoiceProps): JSX.Element {
  const { model, isChosen, ready } = choice;
  const classes = [model === null && "foot", isChosen && "chosen", ready === 0 && "away"];
  return (
    <li class={classes.filter(Boolean).join(" ")} aria-current={isChosen}>
      <h2>
        <button
          type="button"
          onClick={() => {
            onChoose(number);
          }}
        >
          {model === null ? "On foot" : vehicleName(model)}
        </button>
        <Icon outline={model === null ? ON_FOOT : vehicleOutline(model)} name="" />
      </h2>
      {children}
    </li>
  );
}

function VehicleCard({ model, choice }: { model: VehicleModel; choice: HudChoice }): JSX.Element {
  const traits = traitsOfVehicle(model).filter(({ share }) => share !== null);
  return (
    <>
      <p class="role">{vehicleStory(model).role}</p>
      <img src={vehiclePicture(model)} alt={model.type === VehicleKind.tank ? "The tank" : "The aircraft"} />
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
      <p class="stock">{stockOf(choice)}</p>
    </>
  );
}

function stockOf({ ready, total, secondsToNext }: HudChoice): string {
  if (ready > 0) {
    return total === 1 ? "Ready" : `${ready} of ${total} ready`;
  }
  return secondsToNext === null ? "In the field" : `Ready in ${secondsToNext} s`;
}
