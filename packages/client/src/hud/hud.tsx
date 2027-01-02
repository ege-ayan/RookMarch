import { HitPart, type RosterEntry } from "@rookmarch/shared/protocol/server-message";
import type { Standings } from "@rookmarch/shared/standings";
import { Seat } from "@rookmarch/shared/vehicles/seats";
import type { JSX } from "preact";

import { Action } from "../controls/key-bindings.ts";
import { useKeyNames } from "../controls/key-names.ts";
import { Tags } from "../honours/tags.tsx";
import { CaptureBadge } from "./capture-badge.tsx";
import { DeathCard } from "./death-card.tsx";
import { type DeploymentDesk, DeploymentScreen, Fate } from "./deployment-screen.tsx";
import { FootballBar } from "./football-bar.tsx";
import { GoalBadge } from "./goal-badge.tsx";
import type { Kill, RecentNews } from "./hud-news.ts";
import { Alarm, type HudFlight, type HudState } from "./hud-state.ts";
import { KillFeed } from "./kill-feed.tsx";
import { Prompt } from "./prompt.tsx";
import { DeviceHint, StandHud } from "./stand-hud.tsx";
import { StandResult, StandTable } from "./stand-result.tsx";
import { type Opponents, Result, ScoreBar, Scoreboard } from "./standings.tsx";
import { StrikeReport } from "./strike-report.tsx";
import { Summary } from "./summary.tsx";
import { Vitals } from "./vitals.tsx";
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
  const { stand } = state;
  return (
    <>
      {!isDeploying(state) && <div class="corners" />}
      <Signs state={state} news={news} />
      {!isDeploying(state) && <KillFeed feed={news.feed} />}
      <Tags deed={news.deed} praise={news.praise} />
      {news.strike !== null && <StrikeReport key={news.strike.number} strike={news.strike} />}
      {news.capture !== null && state.deployment === null && (
        <CaptureBadge key={news.capture.number} capture={news.capture} />
      )}
      {news.goal !== null && <GoalBadge key={news.goal.number} goal={news.goal} />}
      {isOver || isDeploying(state) ? null : <Progress state={state} teams={teams} standings={standings} />}
      {isInBattle(state, isOver) && <Alive state={state} />}
      {isOver && stand === null && (
        <Summary standings={standings} players={players} playerId={playerId} medals={state.medals} />
      )}
      {isOver ? (
        <Outcome state={state} standings={standings} />
      ) : (
        <Waiting state={state} news={news} teams={teams} standings={standings} desk={desk} />
      )}
      {standings !== null && (isOver || state.wantsScores) && (
        <Deeds {...{ state, standings, teams, players, playerId, isOver }} />
      )}
    </>
  );
}

type DeedsProps = Pick<HudProps, "state" | "teams" | "players" | "playerId"> & {
  standings: Standings;
  isOver: boolean;
};

/** What everyone has done so far. The result of a last stand has that in it. */
function Deeds({ state: { stand }, standings, teams, players, playerId, isOver }: DeedsProps): JSX.Element | null {
  if (stand !== null) {
    return isOver ? null : (
      <div class="stand-scores">
        <StandTable stand={stand} standings={standings} />
      </div>
    );
  }
  return <Scoreboard standings={standings} teams={teams} players={players} playerId={playerId} />;
}

/** For whoever is in the battle. */
function Alive({ state }: { state: HudState }): JSX.Element {
  const { flight, stand } = state;
  return (
    <>
      <Vitals state={state} />
      {flight !== null && <Warning alarm={flight.alarm} />}
      {stand?.isDown !== true && <Hint state={state} />}
    </>
  );
}

/** What flashes up around the middle: hits and wounds. */
function Signs({ state, news: { hit, hurt, damage } }: Pick<HudProps, "state" | "news">): JSX.Element {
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
    </>
  );
}

/** How the match stands, whatever it is about. */
function Progress({ state, teams, standings }: Pick<HudProps, "state" | "teams" | "standings">): JSX.Element | null {
  if (state.stand !== null) {
    return <StandHud stand={state.stand} />;
  }
  return standings === null ? null : (
    <>
      <ScoreBar standings={standings} teams={teams} secondsLeft={state.secondsLeft ?? 0} />
      {state.football !== null && <FootballBar football={state.football} />}
      {state.zones !== null && <ZoneBar zones={state.zones} />}
    </>
  );
}

/** How the match has ended. */
function Outcome({ state, standings }: Pick<HudProps, "state" | "standings">): JSX.Element | null {
  const secondsLeft = state.secondsLeft ?? 0;
  if (state.stand !== null) {
    return standings === null ? null : (
      <StandResult stand={state.stand} standings={standings} secondsLeft={secondsLeft} />
    );
  }
  return standings === null ? null : <Result standings={standings} team={state.team} secondsLeft={secondsLeft} />;
}

/** Whether the player has to see how they are. The result of a last stand covers everything. */
function isInBattle(state: HudState, isOver: boolean): boolean {
  return state.respawnSeconds === null && !isDeploying(state) && !(isOver && state.stand !== null);
}

/** Whether the map lies over everything, with the score above it. */
function isDeploying({ deployment, aftermath, wantsScores }: HudState): boolean {
  return deployment !== null && aftermath === null && !wantsScores;
}

type WaitingProps = Pick<HudProps, "state" | "news" | "desk" | "teams" | "standings">;

/** For whoever is dead, or chooses how to come into the battle. */
function Waiting({ state, news, desk, teams, standings }: WaitingProps): JSX.Element | null {
  const { aftermath, deployment, respawnSeconds, team } = state;
  const { fate } = news;
  if (aftermath !== null) {
    return fate === null || state.wantsScores ? null : <DeathCard kill={fate} aftermath={aftermath} />;
  }
  if (respawnSeconds !== null && state.football !== null) {
    return <p class="substitute">Your next tank comes in {respawnSeconds}</p>;
  }
  if (deployment !== null) {
    return state.wantsScores ? null : (
      <DeploymentScreen {...{ deployment, desk, team, fate }} seconds={respawnSeconds}>
        <Progress state={state} teams={teams} standings={standings} />
      </DeploymentScreen>
    );
  }
  return respawnSeconds === null || state.stand === null ? null : <Missed fate={fate} />;
}

function markerClass({ part, isKill }: { part: HitPart; isKill: boolean }): string {
  const kind = part === HitPart.armour ? "hit-marker armour" : "hit-marker";
  return isKill ? `${kind} kill` : kind;
}

/** What a pilot must do something about at once. */
function Warning({ alarm }: Pick<HudFlight, "alarm">): JSX.Element | null {
  return alarm === null ? null : (
    <p class="warning" role="alert">
      {ALARMS[alarm]}
    </p>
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
    <p class="hint passing">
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
  const { vehicle, flight, stand } = state;
  if (stand !== null && stand.patient !== null) {
    return <HelpHint {...stand.patient} />;
  }
  if (vehicle === null) {
    const device = stand?.device ?? null;
    return (
      <div class={stand === null ? "prompts" : "prompts in-stand"}>
        <WalkersHint state={state} />
        {device !== null && <DeviceHint device={device} />}
      </div>
    );
  }
  if (state.football !== null) {
    return (
      <p class="hint">
        <span>Push the bomb into their goal, but gently</span>
        <Key action={Action.fire} does="Shoot it there" />
      </p>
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
