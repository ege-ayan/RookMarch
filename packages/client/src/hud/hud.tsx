import { ARSENAL } from "@rookmarch/shared/combat/arsenal";
import { HitPart, type RosterEntry } from "@rookmarch/shared/protocol/server-message";
import type { Standings } from "@rookmarch/shared/standings";
import { Seat } from "@rookmarch/shared/vehicles/seats";
import type { JSX } from "preact";

import { Action } from "../controls/key-bindings.ts";
import { useKeyNames } from "../controls/key-names.ts";
import { Tags } from "../honours/tags.tsx";
import { Icon } from "../icons/icon.tsx";
import { vehicleOutline } from "../icons/vehicle-outlines.ts";
import { weaponOutline } from "../icons/weapon-outlines.ts";
import { CaptureBadge } from "./capture-badge.tsx";
import { DeathCard } from "./death-card.tsx";
import { type DeploymentDesk, DeploymentScreen, Fate } from "./deployment-screen.tsx";
import { DrivePanel } from "./drive-panel.tsx";
import { FlightPanel } from "./flight-panel.tsx";
import type { Kill, RecentNews } from "./hud-news.ts";
import { Alarm, type HudFlight, type HudGear, type HudState, type HudVehicle, type HudWeapon } from "./hud-state.ts";
import { KillFeed } from "./kill-feed.tsx";
import { NightHud, NightResult } from "./night-hud.tsx";
import { planeFaultText } from "./plane-fault-text.ts";
import { polishedName } from "./polished-names.ts";
import { Prompt } from "./prompt.tsx";
import { DeviceHint, StandHud, StandResult } from "./stand-hud.tsx";
import { type Opponents, Result, ScoreBar, Scoreboard } from "./standings.tsx";
import { FAULT_NAMES, StrikeReport } from "./strike-report.tsx";
import { Summary } from "./summary.tsx";
import { vehicleName } from "./vehicle-names.ts";
import { WEAPON_NAMES } from "./weapon-names.ts";
import { ZoneBar } from "./zone-bar.tsx";

const ALARMS: Readonly<Record<Alarm, string>> = {
  [Alarm.lowFuel]: "Low fuel",
  [Alarm.noFuel]: "No fuel",
  [Alarm.turningBack]: "Turning back to the battle",
  [Alarm.pullUp]: "Pull up!",
  [Alarm.goingDown]: "Going down!",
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
  const { night, stand } = state;
  return (
    <>
      <Signs state={state} news={news} />
      {!isDeploying(state) && <KillFeed feed={news.feed} />}
      <Tags deed={news.deed} praise={news.praise} />
      {news.strike !== null && <StrikeReport key={news.strike.number} strike={news.strike} />}
      {news.capture !== null && state.deployment === null && (
        <CaptureBadge key={news.capture.number} capture={news.capture} />
      )}
      {isOver || isDeploying(state) ? null : <Progress state={state} news={news} teams={teams} standings={standings} />}
      {state.respawnSeconds === null && !isDeploying(state) && (
        <>
          <Vitals state={state} />
          {(stand === null || !(stand.isDown || isOver)) && <Hint state={state} />}
        </>
      )}
      {isOver && night === null && (
        <Summary standings={standings} players={players} playerId={playerId} medals={state.medals} />
      )}
      {isOver ? (
        <Outcome state={state} standings={standings} />
      ) : (
        <Waiting state={state} news={news} teams={teams} standings={standings} desk={desk} />
      )}
      {standings !== null && (isOver || state.wantsScores) && (
        <Scoreboard
          standings={standings}
          teams={night === null && stand === null ? teams : [teams[0]]}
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

/** How the match stands, whatever it is about. */
function Progress({
  state,
  news,
  teams,
  standings,
}: Pick<HudProps, "state" | "news" | "teams" | "standings">): JSX.Element | null {
  if (state.night !== null) {
    return <NightHud night={state.night} omen={news.omen} />;
  }
  if (state.stand !== null) {
    return <StandHud stand={state.stand} />;
  }
  return standings === null ? null : (
    <>
      <ScoreBar standings={standings} teams={teams} secondsLeft={state.secondsLeft ?? 0} />
      {state.zones !== null && <ZoneBar zones={state.zones} />}
    </>
  );
}

/** How the match has ended. */
function Outcome({ state, standings }: Pick<HudProps, "state" | "standings">): JSX.Element | null {
  const secondsLeft = state.secondsLeft ?? 0;
  if (state.night !== null) {
    return <NightResult night={state.night} secondsLeft={secondsLeft} />;
  }
  if (state.stand !== null) {
    return <StandResult stand={state.stand} secondsLeft={secondsLeft} />;
  }
  return standings === null ? null : <Result standings={standings} team={state.team} secondsLeft={secondsLeft} />;
}

/** Whether the map lies over everything, with the score above it. */
function isDeploying({ deployment, aftermath, wantsScores }: HudState): boolean {
  return deployment !== null && aftermath === null && !wantsScores;
}

type WaitingProps = Pick<HudProps, "state" | "news" | "desk" | "teams" | "standings">;

/** For whoever is dead, or chooses how to come into the battle. */
function Waiting({ state, news, desk, teams, standings }: WaitingProps): JSX.Element | null {
  const { aftermath, deployment, respawnSeconds, hasAsked, team } = state;
  const { fate } = news;
  if (aftermath !== null) {
    return fate === null || state.wantsScores ? null : <DeathCard kill={fate} aftermath={aftermath} />;
  }
  if (deployment !== null) {
    return state.wantsScores ? null : (
      <DeploymentScreen {...{ deployment, desk, team, fate }} seconds={respawnSeconds}>
        <Progress state={state} news={news} teams={teams} standings={standings} />
      </DeploymentScreen>
    );
  }
  if (respawnSeconds === null) {
    return null;
  }
  return state.stand === null ? <Fallen hasAsked={hasAsked} fate={fate} /> : <Missed fate={fate} />;
}

function markerClass({ part, isKill }: { part: HitPart; isKill: boolean }): string {
  const kind = part === HitPart.armour ? "hit-marker armour" : "hit-marker";
  return isKill ? `${kind} kill` : kind;
}

function Vitals({ state: { health, weapon, gear, vehicle, flight, night } }: { state: HudState }): JSX.Element {
  return (
    <>
      {flight !== null && <Flight flight={flight} />}
      {vehicle !== null && vehicle.drive !== null && <DrivePanel drive={vehicle.drive} />}
      {vehicle !== null && vehicle.condition !== null && <VehicleHealth {...vehicle.condition} />}
      <Faults signs={signsOf({ vehicle, flight })} />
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
  const key = useKeyNames();
  return (
    <>
      {isBraced && <span class="braced">Steadied by sandbags</span>}
      {plates > 0 && <output aria-label="Plates">Plates {plates}</output>}
      {utility !== null && (
        <output class={utility.left === 0 ? "none" : ""} aria-label={WEAPON_NAMES[utility.weapon]}>
          <kbd>{key(Action.utility)}</kbd> {`${WEAPON_NAMES[utility.weapon]} ${utility.left}`}{" "}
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

/** What is broken in the player's vehicle, in the words of its crew. */
function signsOf({ vehicle, flight }: Pick<HudState, "vehicle" | "flight">): string[] {
  return [
    ...(vehicle?.faults ?? []).map(({ fault, seconds }) => `${FAULT_NAMES[fault]} ${seconds}`),
    ...(flight?.faults ?? []).map(({ fault, seconds }) => planeFaultText(fault, seconds)),
  ];
}

function Faults({ signs }: { signs: readonly string[] }): JSX.Element | null {
  return signs.length === 0 ? null : (
    <ul class="faults" aria-label="Broken">
      {signs.map((sign) => (
        <li key={sign}>{sign}</li>
      ))}
    </ul>
  );
}

function Flight({ flight }: { flight: HudFlight }): JSX.Element {
  const { alarm } = flight;
  return (
    <>
      {/* A cockpit has instruments of its own. */}
      {!flight.isInCockpit && <FlightPanel flight={flight} />}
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
  state: { offer, mustCrouch, isProne, isAtBase, isMapOpen, unlit, gear },
}: {
  state: HudState;
}): JSX.Element {
  const isInWater = gear?.isAfloat === true;
  const canTakeVehicle = isAtBase && !isMapOpen;
  return (
    <>
      {offer !== null && <Prompt prompt={offer} />}
      {(mustCrouch || isProne || canTakeVehicle || isInWater || unlit !== null) && (
        <p class="hint">
          {canTakeVehicle && <Key action={Action.map} does="Map and vehicles" />}
          {isInWater && <Key action={Action.crouch} does="Dive" />}
          {isInWater && <Key action={Action.jump} does="Climb out at a bank" />}
          {mustCrouch && !isInWater && <Key action={Action.crouch} does="Crouch to steady the gun" />}
          {isProne && <Key action={Action.prone} does="Get up" />}
          {unlit !== null && <Key action={Action.light} does="Light your torch" />}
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
    <Prompt isHeld prompt={{ before: "Help", name, after: "up" }} />
  );
}

function PilotsHint({ flight }: { flight: HudFlight | null }): JSX.Element | null {
  if (flight?.isLost === true) {
    return flight.canBailOut ? <Prompt prompt={{ before: "Bail", name: "out", after: "" }} /> : null;
  }
  return (
    <p class="hint">
      {flight !== null && flight.bombs !== null && <Key action={Action.jump} does="Drop a bomb" />}
      <Key action={Action.forward} does="Faster" />
      <Key action={Action.back} does="Slower" />
      <Key action={Action.left} does="Roll left" />
      <Key action={Action.right} does="Roll right" />
      <Key action={Action.melee} does={flight?.isInCockpit === true ? "Look from behind" : "Cockpit"} />
      {flight?.canBailOut === true && <Key action={Action.use} does="Bail out" />}
    </p>
  );
}

/** What the player could do now with a key that is easily forgotten. */
function Hint({ state }: { state: HudState }): JSX.Element | null {
  const { vehicle, flight, night, stand } = state;
  const patient = night?.patient ?? stand?.patient ?? null;
  if (patient !== null) {
    return <HelpHint {...patient} />;
  }
  if (vehicle === null) {
    // A store says for itself what the key does.
    const store = night?.store ?? null;
    const device = stand?.device ?? null;
    return (
      <div class="prompts">
        {store === null && <WalkersHint state={state} />}
        {device !== null && <DeviceHint device={device} />}
      </div>
    );
  }
  switch (vehicle.seat) {
    case Seat.driver:
    case Seat.gunner: {
      const [number, does] = vehicle.seat === Seat.driver ? [2, "Machine gun"] : [1, "Drive"];
      return (
        <p class="hint">
          <Key action={Action.use} does="Get out" />
          {!vehicle.hasCompany && (
            <>
              <NumberKey number={number} does={does} />
              <Key action={Action.use} isHeld does="Get out and blow it up" />
            </>
          )}
        </p>
      );
    }
    case Seat.pilot:
      return <PilotsHint flight={flight} />;
    case Seat.gun:
      return (
        <p class="hint">
          <Key action={Action.use} does="Leave the gun" />
        </p>
      );
  }
}

type KeyProps = { action: Action; isHeld?: boolean; does: string };

function Key({ action, isHeld = false, does }: KeyProps): JSX.Element {
  const key = useKeyNames();
  return (
    <span>
      <kbd>{isHeld ? `Hold ${key(action)}` : key(action)}</kbd> {does}
    </span>
  );
}

function NumberKey({ number, does }: { number: number; does: string }): JSX.Element {
  return (
    <span>
      <kbd>{number}</kbd> {does}
    </span>
  );
}

/** For someone who has died in the night. They come back with the next wave, if they want to. */
function Fallen({ hasAsked, fate }: { hasAsked: boolean; fate: Kill | null }): JSX.Element {
  return (
    <div class="fallen">
      <p>{fate === null ? "You fell" : <Fate kill={fate} />}</p>
      <p class={hasAsked ? "countdown" : undefined}>
        {hasAsked ? "Back when the wave is over" : <Key action={Action.jump} does="Respawn when the wave is over" />}
      </p>
    </div>
  );
}

/** For someone who has died in a last stand. They come back by themselves as soon as it is quiet. */
function Missed({ fate }: { fate: Kill | null }): JSX.Element {
  return (
    <div class="fallen">
      <p>{fate === null ? "You fell" : <Fate kill={fate} />}</p>
      <p class="countdown">Back when this push or march is over</p>
    </div>
  );
}

function toll({ isSore, isKill }: { isSore: boolean; isKill: boolean }): string {
  if (isKill) {
    return "kill";
  }
  return isSore ? "sore" : "";
}
