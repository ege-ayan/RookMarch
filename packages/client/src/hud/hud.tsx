import { ARSENAL } from "@rookmarch/shared/combat/arsenal";
import { HitPart, KillMeans, type RosterEntry } from "@rookmarch/shared/protocol/server-message";
import type { Standings } from "@rookmarch/shared/standings";
import { Seat } from "@rookmarch/shared/vehicles/seats";
import type { JSX } from "preact";

import { type FeedEntry, HudNewsKind, type Kill, type KillParty, type RecentNews } from "./hud-news.ts";
import {
  Alarm,
  type HudArrival,
  type HudFlight,
  type HudGear,
  type HudState,
  type HudVehicle,
  type HudWeapon,
} from "./hud-state.ts";
import { NightHud, NightResult } from "./night-hud.tsx";
import { type Opponents, Result, ScoreBar, Scoreboard } from "./standings.tsx";
import { TEAM_CLASSES } from "./team-names.ts";
import { vehicleName } from "./vehicle-names.ts";
import { WEAPON_NAMES } from "./weapon-names.ts";

const DEEDS: Readonly<Record<KillMeans, string>> = {
  [KillMeans.shot]: "shot",
  [KillMeans.headshot]: "shot in the head",
  [KillMeans.blast]: "blew up",
  [KillMeans.crush]: "ran over",
  [KillMeans.downed]: "shot down",
  [KillMeans.crash]: "crashed",
  [KillMeans.blade]: "cut down",
  [KillMeans.fall]: "fell too far",
  [KillMeans.mauled]: "got",
};

const ALARMS: Readonly<Record<Alarm, string>> = {
  [Alarm.lowFuel]: "Low fuel. Fly low over your airfield to fill up",
  [Alarm.noFuel]: "No fuel",
  [Alarm.turningBack]: "Turning back to the battle",
  [Alarm.pullUp]: "Pull up!",
};

type HudProps = {
  state: HudState;
  news: RecentNews;
  /** Who fights whom. */
  teams: Opponents;
  players: readonly RosterEntry[];
  playerId: number;
  /** Null before the first word of the score. */
  standings: Standings | null;
};

/** Everything drawn over the picture while playing. */
export function Hud({ state, news, teams, players, playerId, standings }: HudProps): JSX.Element {
  const isOver = standings?.isOver === true;
  const secondsLeft = state.secondsLeft ?? 0;
  const isAlive = state.respawnSeconds === null;
  const { night } = state;
  return (
    <>
      {isAlive && state.isInScope && <div class="scope" />}
      {news.hit !== null && <div key={`hit ${news.hit.number}`} class={markerClass(news.hit)} />}
      {news.hurt !== null && (
        <div key={`hurt ${news.hurt.number}`} class="hurt" style={{ rotate: `${news.hurt.angle}rad` }} />
      )}
      <ol class="kills">
        {news.feed.map((entry) => (
          <FeedLine key={entry.number} entry={entry} />
        ))}
      </ol>
      {night !== null && !isOver && <NightHud night={night} />}
      {night !== null && news.points !== null && (
        <p key={`points ${news.points.number}`} class="earned">
          +{news.points.amount}
        </p>
      )}
      {night === null && standings !== null && !isOver && (
        <ScoreBar standings={standings} teams={teams} secondsLeft={secondsLeft} />
      )}
      {isAlive && (
        <>
          <Vitals state={state} />
          <Hint state={state} />
        </>
      )}
      {state.respawnSeconds !== null && !isOver && (
        <Fallen seconds={night === null ? state.respawnSeconds : null} feed={news.feed} arrivals={state.arrivals} />
      )}
      {night !== null && isOver && <NightResult night={night} secondsLeft={secondsLeft} />}
      {night === null && standings !== null && isOver && (
        <Result standings={standings} team={state.team} secondsLeft={secondsLeft} />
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

function markerClass({ part, isKill }: { part: HitPart; isKill: boolean }): string {
  const kind = part === HitPart.armour ? "hit-marker armour" : "hit-marker";
  return isKill ? `${kind} kill` : kind;
}

function Vitals({ state: { health, weapon, gear, vehicle, flight } }: { state: HudState }): JSX.Element {
  return (
    <>
      {flight !== null && <Flight flight={flight} />}
      {vehicle !== null && vehicle.condition !== null && <VehicleHealth {...vehicle.condition} />}
      <output class={health <= 35 ? "vital health low" : "vital health"} aria-label="Health">
        {health}
      </output>
      <div class="gear">
        {gear !== null && <Gear gear={gear} />}
        <span>{WEAPON_NAMES[weapon.weapon]}</span>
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

function VehicleHealth({ name, health, full }: NonNullable<HudVehicle["condition"]>): JSX.Element {
  const share = health / full;
  return (
    <output class={share <= 0.4 ? "tank low" : "tank"} aria-label="Vehicle">
      <span class="bar" style={{ width: `${share * 100}%` }} />
      <span class="amount">
        {name} {health}
      </span>
    </output>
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

function WalkersHint({ state: { boarding, mustCrouch } }: { state: HudState }): JSX.Element | null {
  return boarding === null && !mustCrouch ? null : (
    <p class="hint">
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

/** `seconds` is null for someone who comes back when the wave is over. */
type FallenProps = { seconds: number | null; feed: readonly FeedEntry[]; arrivals: readonly HudArrival[] };

function Fallen({ seconds, feed, arrivals }: FallenProps): JSX.Element {
  const last = feed.filter((entry) => entry.kind === HudNewsKind.kill).findLast(({ victim }) => victim.isSelf);
  return (
    <div class="fallen">
      <p>{last === undefined ? "You fell" : fateOf(last)}</p>
      <p class="countdown">{seconds === null ? "Back when the wave is over" : `Back in ${seconds}`}</p>
      {arrivals.length > 1 && (
        <ol class="arrivals" aria-label="Come back">
          {arrivals.map(({ name, isChosen }, index) => (
            <li key={name} class={isChosen ? "chosen" : ""}>
              <Key name={String(index + 1)} does={name} />
            </li>
          ))}
        </ol>
      )}
    </div>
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

function FeedLine({ entry }: { entry: FeedEntry }): JSX.Element {
  if (entry.kind === HudNewsKind.prize) {
    return (
      <li>
        The last <span class={TEAM_CLASSES[entry.vehicle.make]}>{vehicleName(entry.vehicle)}</span> of the foundry is
        ready
      </li>
    );
  }
  if (entry.kind === HudNewsKind.door) {
    return <li>The {entry.name} is open</li>;
  }
  if (entry.kind === HudNewsKind.wreck) {
    return (
      <li>
        <Party party={entry.killer} self="You" /> destroyed a{" "}
        <span class={TEAM_CLASSES[entry.vehicle.make]}>{vehicleName(entry.vehicle)}</span>
      </li>
    );
  }
  const { killer, victim, means } = entry;
  if (means === KillMeans.crash || means === KillMeans.fall) {
    return (
      <li>
        <Party party={victim} self="You" /> {DEEDS[means]}
      </li>
    );
  }
  const isOwnFault = killer.isSelf && victim.isSelf;
  return (
    <li>
      <Party party={killer} self="You" /> {DEEDS[means]} <Party party={victim} self={isOwnFault ? "yourself" : "you"} />
    </li>
  );
}

/** `self` is what the player at this computer is called instead of their name. */
function Party({ party: { name, team, isSelf }, self }: { party: KillParty; self: string }): JSX.Element {
  return <span class={team === null ? "undead" : TEAM_CLASSES[team]}>{isSelf ? self : name}</span>;
}

/** Minutes and seconds. */
function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
