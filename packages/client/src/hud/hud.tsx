import { ARSENAL } from "@rookmarch/shared/combat/arsenal";
import type { Kit } from "@rookmarch/shared/combat/kits";
import { HitPart, type RosterEntry } from "@rookmarch/shared/protocol/server-message";
import type { Standings } from "@rookmarch/shared/standings";
import { Seat } from "@rookmarch/shared/vehicles/seats";
import type { JSX } from "preact";

import { Tags } from "../honours/tags.tsx";
import { Icon } from "../icons/icon.tsx";
import { vehicleOutline } from "../icons/vehicle-outlines.ts";
import { weaponOutline } from "../icons/weapon-outlines.ts";
import { DeathCard } from "./death-card.tsx";
import { type DeploymentDesk, DeploymentScreen, Fate } from "./deployment-screen.tsx";
import type { Kill, RecentNews } from "./hud-news.ts";
import { Alarm, type HudFlight, type HudGear, type HudState, type HudVehicle, type HudWeapon } from "./hud-state.ts";
import { KillFeed } from "./kill-feed.tsx";
import { NightHud, NightResult } from "./night-hud.tsx";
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
  const granted = players.find(({ id }) => id === playerId)?.kit ?? desk.settings.kit;
  const isOver = standings?.isOver === true;
  const { night } = state;
  return (
    <>
      <Signs state={state} news={news} />
      <KillFeed feed={news.feed} />
      <Tags deeds={news.deeds} />
      {news.strike !== null && <StrikeReport key={news.strike.number} strike={news.strike} />}
      {isOver ? null : <Progress state={state} teams={teams} standings={standings} />}
      {state.respawnSeconds === null && (
        <>
          <Vitals state={state} />
          <Hint state={state} />
        </>
      )}
      {isOver ? (
        <Outcome state={state} standings={standings} />
      ) : (
        <Waiting state={state} news={news} desk={desk} granted={granted} />
      )}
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
function Signs({ state, news: { hit, hurt, points } }: Pick<HudProps, "state" | "news">): JSX.Element {
  return (
    <>
      {state.respawnSeconds === null && state.isInScope && <div class="scope" />}
      {hit !== null && <div key={`hit ${hit.number}`} class={markerClass(hit)} />}
      {hurt !== null && <div key={`hurt ${hurt.number}`} class="hurt" style={{ rotate: `${hurt.angle}rad` }} />}
      {state.night !== null && points !== null && (
        <p key={`points ${points.number}`} class="earned">
          +{points.amount}
        </p>
      )}
    </>
  );
}

/** How the match or the night stands. */
function Progress({ state, teams, standings }: Pick<HudProps, "state" | "teams" | "standings">): JSX.Element | null {
  if (state.night !== null) {
    return <NightHud night={state.night} />;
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

type WaitingProps = Pick<HudProps, "state" | "news" | "desk"> & { granted: Kit };

/** For whoever is dead, or chooses how to come into the battle. */
function Waiting({ state, news: { fate }, desk, granted }: WaitingProps): JSX.Element | null {
  const { night, aftermath, deployment, respawnSeconds, team } = state;
  if (aftermath !== null) {
    return fate === null || state.wantsScores ? null : <DeathCard kill={fate} aftermath={aftermath} />;
  }
  if (deployment !== null) {
    return state.wantsScores ? null : (
      <DeploymentScreen
        deployment={deployment}
        desk={desk}
        granted={granted}
        team={team}
        seconds={respawnSeconds}
        fate={fate}
      />
    );
  }
  return respawnSeconds === null ? null : <Fallen seconds={night === null ? respawnSeconds : null} fate={fate} />;
}

function markerClass({ part, isKill }: { part: HitPart; isKill: boolean }): string {
  const kind = part === HitPart.armour ? "hit-marker armour" : "hit-marker";
  return isKill ? `${kind} kill` : kind;
}

function Vitals({ state: { health, weapon, gear, vehicle, flight } }: { state: HudState }): JSX.Element {
  return (
    <>
      {flight !== null && <Flight flight={flight} />}
      {vehicle !== null && vehicle.condition !== null && <VehicleHealth {...vehicle.condition} />}
      {vehicle !== null && vehicle.faults.length > 0 && <Faults faults={vehicle.faults} />}
      <output class={health <= 35 ? "vital health low" : "vital health"} aria-label="Health">
        {health}
      </output>
      <div class="gear">
        {gear !== null && <Gear gear={gear} />}
        <span>
          {WEAPON_NAMES[weapon.weapon]} <Icon outline={weaponOutline(weapon.weapon)} name="" />
        </span>
      </div>
      <Rounds weapon={weapon} />
    </>
  );
}

function Gear({ gear: { thrown, sandbags } }: { gear: HudGear }): JSX.Element {
  return (
    <>
      {sandbags !== null && <Supply name="Sandbags" left={sandbags} />}
      {thrown !== null && <Supply name={WEAPON_NAMES[thrown.weapon]} left={thrown.left} />}
    </>
  );
}

function Supply({ name, left }: { name: string; left: number }): JSX.Element {
  return (
    <output class={left === 0 ? "none" : ""} aria-label={name}>
      {`${name} ${left}`}
    </output>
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

/** A blade has no rounds. What cannot be loaded for ever tells how often it still can be. */
function Rounds({ weapon }: { weapon: HudWeapon }): JSX.Element | null {
  const { rounds, magazine, isReloading, spares } = weapon;
  if (ARSENAL[weapon.weapon].isBlade) {
    return null;
  }
  const isLow = rounds <= magazine / 4;
  return (
    <output class={isLow ? "vital rounds low" : "vital rounds"} aria-label="Rounds">
      {isReloading ? "Reloading" : `${rounds}/${spares ?? magazine}`}
    </output>
  );
}

function WalkersHint({
  state: { boarding, mustCrouch, isAtBase, isMapOpen },
}: {
  state: HudState;
}): JSX.Element | null {
  const canTakeVehicle = isAtBase && !isMapOpen;
  return boarding === null && !mustCrouch && !canTakeVehicle ? null : (
    <p class="hint">
      {canTakeVehicle && <Key name="M" does="Map and vehicles" />}
      {boarding !== null && <Key name="E" does={boarding} />}
      {mustCrouch && <Key name="C" does="Crouch to steady the gun" />}
    </p>
  );
}

function HelpHint({ name, revival }: { name: string; revival: number }): JSX.Element {
  return (
    <p class="hint">
      {revival > 0 ? (
        <progress value={revival} aria-label={`Helping ${name} up`} />
      ) : (
        <Key name="Hold E" does={`Help ${name} up`} />
      )}
    </p>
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
          <Key name="E" does="Get out" />
          {!vehicle.hasCompany && (
            <>
              <Key name={key} does={does} />
              <Key name="Hold E" does="Get out and blow it up" />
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
          {flight?.canBailOut === true && <Key name="E" does="Bail out" />}
        </p>
      );
    case Seat.gun:
      return (
        <p class="hint">
          <Key name="E" does="Leave the gun" />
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

/** For someone who has nothing to choose while they wait. `seconds` is null for until the wave is over. */
function Fallen({ seconds, fate }: { seconds: number | null; fate: Kill | null }): JSX.Element {
  return (
    <div class="fallen">
      <p>{fate === null ? "You fell" : <Fate kill={fate} />}</p>
      <p class="countdown">{seconds === null ? "Back when the wave is over" : `Back in ${seconds}`}</p>
    </div>
  );
}

/** Minutes and seconds. */
function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
