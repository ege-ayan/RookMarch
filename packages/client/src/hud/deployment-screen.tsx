import { KillMeans } from "@rookmarch/shared/protocol/server-message";
import type { Team } from "@rookmarch/shared/team";
import { VehicleKind } from "@rookmarch/shared/vehicles/seats";
import type { VehicleModel } from "@rookmarch/shared/vehicles/vehicle-model";
import type { JSX } from "preact";

import { traitsOfVehicle } from "../armoury/traits.ts";
import { vehicleStory } from "../armoury/vehicle-stories.ts";
import { EmblemIcon, Icon } from "../icons/icon.tsx";
import { ON_FOOT } from "../icons/pixel-icons.ts";
import { vehicleOutline } from "../icons/vehicle-outlines.ts";
import type { Kill } from "./hud-news.ts";
import type { HudChoice, HudDeployment } from "./hud-state.ts";
import { Manner } from "./kill-feed.tsx";
import { TEAM_NAMES } from "./team-names.ts";
import { vehicleName } from "./vehicle-names.ts";
import { vehiclePicture } from "./vehicle-pictures.ts";

type DeploymentScreenProps = {
  deployment: HudDeployment;
  team: Team;
  /** Until the player is in the battle, null when they are in it already. */
  seconds: number | null;
  /** How they died, null if they have not. */
  fate: Kill | null;
};

/** Beside the map: everything that the player can go into battle in. */
export function DeploymentScreen({ deployment, team, seconds, fate }: DeploymentScreenProps): JSX.Element {
  const { isBeginning, choices } = deployment;
  return (
    <div class="deployment-screen">
      <header>
        <h1>
          <EmblemIcon team={team} /> {TEAM_NAMES[team]}
        </h1>
        <p>
          {seconds !== null && !isBeginning && fate !== null ? <Fate kill={fate} /> : "Choose how to go into battle"}
        </p>
        {seconds !== null && (
          <p class="countdown" role="timer">
            {isBeginning ? `On foot in ${seconds}` : `Back in ${seconds}`}
          </p>
        )}
      </header>
      <ol class="choices" aria-label="Go into battle">
        {choices.map((choice, index) => (
          <Choice key={index} number={index + 1} choice={choice} />
        ))}
      </ol>
      <p class="legend">
        <span class="friend">Friends</span>
        <span class="enemy">Enemies in sight</span>
        {seconds === null && (
          <span>
            <kbd>M</kbd> Close the map
          </span>
        )}
      </p>
    </div>
  );
}

/** How the player has died, in words and signs. */
export function Fate({ kill }: { kill: Kill }): JSX.Element {
  return (
    <>
      {fateOf(kill)} <Manner kill={kill} />
    </>
  );
}

function fateOf({ killer, means }: Kill): string {
  if (means === KillMeans.crash) {
    return "You crashed";
  }
  if (means === KillMeans.fall) {
    return "You fell too far";
  }
  return killer.isSelf ? "You blew yourself up" : `Killed by ${killer.name}`;
}

function Choice({ number, choice }: { number: number; choice: HudChoice }): JSX.Element {
  const { model, isChosen, ready } = choice;
  const classes = [model === null && "foot", isChosen && "chosen", ready === 0 && "away"];
  return (
    <li class={classes.filter(Boolean).join(" ")} aria-current={isChosen}>
      <h2>
        <kbd>{number}</kbd> {model === null ? "On foot" : vehicleName(model)}
        <Icon outline={model === null ? ON_FOOT : vehicleOutline(model)} name="" />
      </h2>
      {model !== null && <VehicleCard model={model} choice={choice} />}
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
