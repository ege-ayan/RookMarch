import { ARSENAL } from "@rookmarch/shared/combat/arsenal";
import { HitPart, type RosterEntry } from "@rookmarch/shared/protocol/server-message";
import type { Standings } from "@rookmarch/shared/standings";
import { Seat } from "@rookmarch/shared/vehicles/seats";
import type { JSX } from "preact";

import { Tags } from "../honours/tags.tsx";
import { Icon } from "../icons/icon.tsx";
import { vehicleOutline } from "../icons/vehicle-outlines.ts";
import { weaponOutline } from "../icons/weapon-outlines.ts";
import { CaptureBadge } from "./capture-badge.tsx";
import { DeathCard } from "./death-card.tsx";
import { type DeploymentDesk, DeploymentScreen, Fate } from "./deployment-screen.tsx";
import type { Kill, RecentNews } from "./hud-news.ts";
import { Alarm, type HudFlight, type HudGear, type HudState, type HudVehicle, type HudWeapon } from "./hud-state.ts";
import { KillFeed } from "./kill-feed.tsx";
import { NightHud, NightResult } from "./night-hud.tsx";
import { polishedName } from "./polished-names.ts";
import { Prompt } from "./prompt.tsx";
import { type Opponents, Result, ScoreBar, Scoreboard } from "./standings.tsx";
import { FAULT_NAMES, StrikeReport } from "./strike-report.tsx";
import { vehicleName } from "./vehicle-names.ts";
import { WEAPON_NAMES } from "./weapon-names.ts";
import { ZoneBar } from "./zone-bar.tsx";

const ALARMS: Readonly<Record<Alarm, string>> = {
  [Alarm.lowFuel]: "Low fuel. Fly low over your airfield to fill up",
  [Alarm.noFuel]: "No fuel",
  [Alarm.turningBack]: "Turning back to the battle",
  [Alarm.pullUp]: "Pull up!",
};

type HudProps = {
  state: HudState;
  news: RecentNews;
  /** Takes what the player chooses before a life. */
  desk: DeploymentDesk;
  /** Who fights whom. */
  teams: Opponents;
  players: readonly RosterEntry[];
  playerId: number;
  /** Null before the first word of the score. */
  standings: Standings | null;
};

/** Everything drawn over the picture while playing. */
export function Hud({ state, news, desk, teams, players, playerId, standings }: HudProps): JSX.Element {
  const isOver = standings?.isOver === true;
  const { night } = state;
  return (
    <>
      <Signs state={state} news={news} />
      <KillFeed feed={news.feed} />
      <Tags deed={news.deed} praise={news.praise} />
      {news.strike !== null && <StrikeReport key={news.strike.number} strike={news.strike} />}
      {news.capture !== null && state.deployment === null && (
        <CaptureBadge key={news.capture.number} capture={news.capture} />
      )}
      {isOver ? null : <Progress state={state} news={news} teams={teams} standings={standings} />}
      {state.respawnSeconds === null && (
        <>
          <Vitals state={state} />
          <Hint state={state} />
        </>
      )}
      {isOver ? <Outcome state={state} standings={standings} /> : <Waiting state={state} news={news} desk={desk} />}
      {standings !== null && (isOver || state.wantsScores) && (
        <Scoreboard
          standings={standings}
          teams={night === null ? teams : [teams[0]]}
          players={players}
          playerId={playerId}
        />
      )}
    </>
  );
}

/** What flashes up around the middle: hits, wounds and money. */
function Signs({ state, news: { hit, hurt, damage, points } }: Pick<HudProps, "state" | "news">): JSX.Element {
  return (
    <>
      {state.respawnSeconds === null && state.isInScope && <div class="scope" />}
      {hit !== null && <div key={`hit ${hit.number}`} class={markerClass(hit)} />}
      {hurt !== null && <div key={`hurt ${hurt.number}`} class="hurt" style={{ rotate: `${hurt.angle}rad` }} />}
      {damage.map(({ number, amount, isSore, isKill }) => (
        <p key={`damage ${number}`} class={`damage way-${number % 5} ${toll({ isSore, isKill })}`}>
          {amount}
        </p>
      ))}
      {state.night !== null && points !== null && (
        <p key={`points ${points.number}`} class="earned">
          +{points.amount}
        </p>
      )}
    </>
  );
}

/** How the match or the night stands. */
function Progress({
  state,
  news,
  teams,
  standings,
}: Pick<HudProps, "state" | "news" | "teams" | "standings">): JSX.Element | null {
  if (state.night !== null) {
    return <NightHud night={state.night} omen={news.omen} />;
  }
  return standings === null ? null : (
    <>
      <ScoreBar standings={standings} teams={teams} secondsLeft={state.secondsLeft ?? 0} />
      {state.zones !== null && state.deployment === null && <ZoneBar zones={state.zones} />}
    </>
  );
}

/** How the match or the night has ended. */
function Outcome({ state, standings }: Pick<HudProps, "state" | "standings">): JSX.Element | null {
  const secondsLeft = state.secondsLeft ?? 0;
  if (state.night !== null) {
    return <NightResult night={state.night} secondsLeft={secondsLeft} />;
  }
  return standings === null ? null : <Result standings={standings} team={state.team} secondsLeft={secondsLeft} />;
}

type WaitingProps = Pick<HudProps, "state" | "news" | "desk">;

/** For whoever is dead, or chooses how to come into the battle. */
function Waiting({ state, news: { fate }, desk }: WaitingProps): JSX.Element | null {
  const { aftermath, deployment, respawnSeconds, hasAsked, team } = state;
  if (aftermath !== null) {
    return fate === null || state.wantsScores ? null : <DeathCard kill={fate} aftermath={aftermath} />;
  }
  if (deployment !== null) {
    return state.wantsScores ? null : (
      <DeploymentScreen deployment={deployment} desk={desk} team={team} seconds={respawnSeconds} fate={fate} />
    );
  }
  return respawnSeconds === null ? null : <Fallen hasAsked={hasAsked} fate={fate} />;
}

function markerClass({ part, isKill }: { part: HitPart; isKill: boolean }): string {
  const kind = part === HitPart.armour ? "hit-marker armour" : "hit-marker";
  return isKill ? `${kind} kill` : kind;
}

function Vitals({ state: { health, weapon, gear, vehicle, flight, night } }: { state: HudState }): JSX.Element {
  return (
    <>
      {flight !== null && <Flight flight={flight} />}
      {vehicle !== null && vehicle.condition !== null && <VehicleHealth {...vehicle.condition} />}
      {vehicle !== null && vehicle.faults.length > 0 && <Faults faults={vehicle.faults} />}
      <output class={health <= 35 ? "vital health low" : "vital health"} aria-label="Health">
        {health}
      </output>
      {gear !== null && gear.breath !== null && <Breath share={gear.breath} />}
      <div class="gear">
        {gear !== null && <Gear gear={gear} />}
        {weapon !== null && (
          <span class={`polish-${night?.polish ?? 0}`}>
            {polishedName(weapon.weapon, night?.polish ?? 0)} <Icon outline={weaponOutline(weapon.weapon)} name="" />
          </span>
        )}
      </div>
      {weapon !== null && <Rounds weapon={weapon} />}
    </>
  );
}

/** How long the player can still stay under water. */
function Breath({ share }: { share: number }): JSX.Element {
  return (
    <output class={share < 0.3 ? "breath low" : "breath"} aria-label="Breath">
      <span class="bar" style={{ width: `${share * 100}%` }} />
      <span class="amount">Breath</span>
    </output>
  );
}

function Gear({ gear: { utility, plates, isBraced } }: { gear: HudGear }): JSX.Element {
  return (
    <>
      {isBraced && <span class="braced">Steadied by sandbags</span>}
      {plates > 0 && <output aria-label="Plates">Plates {plates}</output>}
      {utility !== null && (
        <output class={utility.left === 0 ? "none" : ""} aria-label={WEAPON_NAMES[utility.weapon]}>
          <kbd>G</kbd> {`${WEAPON_NAMES[utility.weapon]} ${utility.left}`}{" "}
          <Icon outline={weaponOutline(utility.weapon)} name="" />
        </output>
      )}
    </>
  );
}

function VehicleHealth({ model, health, full }: NonNullable<HudVehicle["condition"]>): JSX.Element {
  const share = health / full;
  return (
    <output class={share <= 0.4 ? "tank low" : "tank"} aria-label="Vehicle">
      <span class="bar" style={{ width: `${share * 100}%` }} />
      <span class="amount">
        <Icon outline={vehicleOutline(model)} name="" /> {vehicleName(model)} {health}
      </span>
    </output>
  );
}

function Faults({ faults }: Pick<HudVehicle, "faults">): JSX.Element {
  return (
    <ul class="faults" aria-label="Broken">
      {faults.map(({ fault, seconds }) => (
        <li key={fault}>
          {FAULT_NAMES[fault]} {seconds}
        </li>
      ))}
    </ul>
  );
}

function Flight({ flight: { speed, altitude, fuel, bombs, alarm } }: { flight: HudFlight }): JSX.Element {
  return (
    <>
      <p class="flight">
        <output aria-label="Speed">{speed} km/h</output>
        <output aria-label="Altitude">{altitude} m</output>
        <output aria-label="Fuel">Fuel {clock(fuel)}</output>
        {bombs !== null && (
          <output aria-label="Bombs">
            {bombs.isReloading ? "Loading bombs" : `${WEAPON_NAMES[bombs.weapon]} ${bombs.rounds}`}
          </output>
        )}
      </p>
      {alarm !== null && (
        <p class="warning" role="alert">
          {ALARMS[alarm]}
        </p>
      )}
    </>
  );
}

/** A blade has no rounds. What cannot be loaded for ever tells how many are left. */
function Rounds({ weapon }: { weapon: HudWeapon }): JSX.Element | null {
  const { rounds, magazine, isReloading, reserve } = weapon;
  if (ARSENAL[weapon.weapon].isBlade) {
    return null;
  }
  if (isReloading) {
    return (
      <output class="vital rounds loading" aria-label="Rounds">
        Reloading
      </output>
    );
  }
  const isLow = rounds <= magazine / 4 || (rounds === 0 && reserve === 0);
  return (
    <output class={isLow ? "vital rounds low" : "vital rounds"} aria-label="Rounds">
      {`${rounds}/${reserve ?? magazine}`}
    </output>
  );
}

function WalkersHint({
  state: { offer, mustCrouch, isAtBase, isMapOpen, unlit, gear },
}: {
  state: HudState;
}): JSX.Element {
  const isInWater = gear?.isAfloat === true;
  const canTakeVehicle = isAtBase && !isMapOpen;
  return (
    <>
      {offer !== null && <Prompt prompt={offer} />}
      {(mustCrouch || canTakeVehicle || isInWater || unlit !== null) && (
        <p class="hint">
          {canTakeVehicle && <Key name="M" does="Map and vehicles" />}
          {isInWater && <Key name="C" does="Dive" />}
          {isInWater && <Key name="Space" does="Climb out at a bank" />}
          {mustCrouch && !isInWater && <Key name="C" does="Crouch to steady the gun" />}
          {unlit !== null && <Key name="L" does="Light your torch" />}
        </p>
      )}
    </>
  );
}

function HelpHint({ name, revival }: { name: string; revival: number }): JSX.Element {
  return revival > 0 ? (
    <p class="prompt">
      <progress value={revival} aria-label={`Helping ${name} up`} />
    </p>
  ) : (
    <Prompt press="Hold F" prompt={{ before: "Help", name, after: "up" }} />
  );
}

/** What the player could do now with a key that is easily forgotten. */
function Hint({ state }: { state: HudState }): JSX.Element | null {
  const { vehicle, flight, night } = state;
  const patient = night?.patient ?? null;
  if (patient !== null) {
    return <HelpHint {...patient} />;
  }
  if (vehicle === null) {
    // A store says for itself what the key does.
    return (night?.store ?? null) === null ? <WalkersHint state={state} /> : null;
  }
  switch (vehicle.seat) {
    case Seat.driver:
    case Seat.gunner: {
      const [key, does] = vehicle.seat === Seat.driver ? ["2", "Machine gun"] : ["1", "Drive"];
      return (
        <p class="hint">
          <Key name="F" does="Get out" />
          {!vehicle.hasCompany && (
            <>
              <Key name={key} does={does} />
              <Key name="Hold F" does="Get out and blow it up" />
            </>
          )}
        </p>
      );
    }
    case Seat.pilot:
      return (
        <p class="hint">
          {flight !== null && flight.bombs !== null && <Key name="Space" does="Drop a bomb" />}
          <Key name="W S" does="Faster, slower" />
          <Key name="V" does={flight?.isInCockpit === true ? "Look from behind" : "Cockpit"} />
          {flight?.canBailOut === true && <Key name="F" does="Bail out" />}
        </p>
      );
    case Seat.gun:
      return (
        <p class="hint">
          <Key name="F" does="Leave the gun" />
        </p>
      );
  }
}

function Key({ name, does }: { name: string; does: string }): JSX.Element {
  return (
    <span>
      <kbd>{name}</kbd> {does}
    </span>
  );
}

/** For someone who has died in the night. They come back with the next wave, if they want to. */
function Fallen({ hasAsked, fate }: { hasAsked: boolean; fate: Kill | null }): JSX.Element {
  return (
    <div class="fallen">
      <p>{fate === null ? "You fell" : <Fate kill={fate} />}</p>
      <p class={hasAsked ? "countdown" : undefined}>
        {hasAsked ? "Back when the wave is over" : <Key name="Space" does="Respawn when the wave is over" />}
      </p>
    </div>
  );
}

/** Minutes and seconds. */
function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function toll({ isSore, isKill }: { isSore: boolean; isKill: boolean }): string {
  if (isKill) {
    return "kill";
  }
  return isSore ? "sore" : "";
}
