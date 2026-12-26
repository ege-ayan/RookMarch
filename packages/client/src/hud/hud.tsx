import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { HitPart, KillMeans } from "@rookmarch/shared/protocol/server-message";
import { FULL_PLANE_HEALTH } from "@rookmarch/shared/vehicles/plane";
import { Seat } from "@rookmarch/shared/vehicles/seats";
import { FULL_TANK_HEALTH } from "@rookmarch/shared/vehicles/tank";
import type { JSX } from "preact";

import { type FeedEntry, HudNewsKind, type Kill, type KillParty, type RecentNews } from "./hud-news.ts";
import type { HudFlight, HudState, HudWeapon } from "./hud-state.ts";
import { TEAM_CLASSES } from "./team-names.ts";
import { boardingHint, vehicleName } from "./vehicle-names.ts";

const WEAPON_NAMES: Readonly<Record<Weapon, string>> = {
  [Weapon.rifle]: "Rifle",
  [Weapon.launcher]: "Rocket launcher",
  [Weapon.machineGun]: "Machine gun",
  [Weapon.cannon]: "Main gun",
  [Weapon.wingGuns]: "Machine guns",
  [Weapon.bomb]: "Bombs",
  [Weapon.flak]: "Flak",
  [Weapon.grenade]: "Grenades",
};

const DEEDS: Readonly<Record<KillMeans, string>> = {
  [KillMeans.shot]: "shot",
  [KillMeans.headshot]: "shot in the head",
  [KillMeans.blast]: "blew up",
  [KillMeans.crush]: "ran over",
  [KillMeans.downed]: "shot down",
  [KillMeans.crash]: "crashed",
};

/** Everything drawn over the picture while playing. */
export function Hud({ state, news }: { state: HudState; news: RecentNews }): JSX.Element {
  const isAlive = state.respawnSeconds === null;
  // Only a rifle has sights of its own to aim with.
  const hasCrosshair = isAlive && (!state.isAiming || state.vehicle !== null);
  return (
    <>
      {hasCrosshair && <div class="crosshair" />}
      {news.hit !== null && <div key={`hit ${news.hit.number}`} class={markerClass(news.hit)} />}
      {news.hurt !== null && (
        <div key={`hurt ${news.hurt.number}`} class="hurt" style={{ rotate: `${news.hurt.angle}rad` }} />
      )}
      <ol class="kills">
        {news.feed.map((entry) => (
          <FeedLine key={entry.number} entry={entry} />
        ))}
      </ol>
      {state.respawnSeconds === null ? (
        <>
          <Vitals state={state} />
          <Hint state={state} />
        </>
      ) : (
        <Fallen seconds={state.respawnSeconds} feed={news.feed} />
      )}
    </>
  );
}

function markerClass({ part, isKill }: { part: HitPart; isKill: boolean }): string {
  const kind = part === HitPart.armour ? "hit-marker armour" : "hit-marker";
  return isKill ? `${kind} kill` : kind;
}

function Vitals({ state: { health, weapon, grenades, vehicle, flight } }: { state: HudState }): JSX.Element {
  return (
    <>
      {flight !== null && <Flight flight={flight} />}
      {vehicle !== null && vehicle.health !== null && <VehicleHealth seat={vehicle.seat} health={vehicle.health} />}
      <output class={health <= 35 ? "vital health low" : "vital health"} aria-label="Health">
        {health}
      </output>
      <span class="weapon">{WEAPON_NAMES[weapon.weapon]}</span>
      {grenades !== null && (
        <output class={grenades === 0 ? "grenades none" : "grenades"} aria-label="Grenades">
          {`Grenades ${grenades}`}
        </output>
      )}
      <Rounds weapon={weapon} />
    </>
  );
}

function VehicleHealth({ seat, health }: { seat: Seat; health: number }): JSX.Element {
  const [name, full] = seat === Seat.pilot ? ["Plane", FULL_PLANE_HEALTH] : ["Tank", FULL_TANK_HEALTH];
  const share = health / full;
  return (
    <output class={share <= 0.4 ? "tank low" : "tank"} aria-label={name}>
      <span class="bar" style={{ width: `${share * 100}%` }} />
      <span class="amount">
        {name} {health}
      </span>
    </output>
  );
}

function Flight({ flight: { speed, altitude, bombs, isTurningBack } }: { flight: HudFlight }): JSX.Element {
  return (
    <>
      <p class="flight">
        <output aria-label="Speed">{speed} km/h</output>
        <output aria-label="Altitude">{altitude} m</output>
        <output aria-label="Bombs">{bombs.isReloading ? "Loading bombs" : `Bombs ${bombs.rounds}`}</output>
      </p>
      {isTurningBack && (
        <p class="warning" role="alert">
          Turning back to the battle
        </p>
      )}
    </>
  );
}

function Rounds({ weapon: { rounds, magazine, isReloading } }: { weapon: HudWeapon }): JSX.Element {
  const isLow = rounds <= magazine / 4;
  return (
    <output class={isLow ? "vital rounds low" : "vital rounds"} aria-label="Rounds">
      {isReloading ? "Reloading" : `${rounds}/${magazine}`}
    </output>
  );
}

/** What the player could do now with a key that is easily forgotten. */
function Hint({ state: { team, vehicle, flight, seatInReach } }: { state: HudState }): JSX.Element | null {
  if (vehicle === null) {
    return seatInReach === null ? null : (
      <p class="hint">
        <Key name="E" does={boardingHint(seatInReach, team)} />
      </p>
    );
  }
  switch (vehicle.seat) {
    case Seat.driver:
    case Seat.gunner: {
      const [key, does] = vehicle.seat === Seat.driver ? ["2", "Machine gun"] : ["1", "Drive"];
      return (
        <p class="hint">
          <Key name="E" does="Get out" />
          {!vehicle.hasCompany && <Key name={key} does={does} />}
        </p>
      );
    }
    case Seat.pilot:
      return (
        <p class="hint">
          <Key name="Space" does="Drop a bomb" />
          <Key name="W S" does="Faster, slower" />
          {flight?.canBailOut === true && <Key name="E" does="Bail out" />}
        </p>
      );
    case Seat.flak:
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

function Fallen({ seconds, feed }: { seconds: number; feed: readonly FeedEntry[] }): JSX.Element {
  const last = feed.filter((entry) => entry.kind === HudNewsKind.kill).findLast(({ victim }) => victim.isSelf);
  return (
    <div class="fallen">
      <p>{last === undefined ? "You fell" : fateOf(last)}</p>
      <p class="countdown">Back in {seconds}</p>
    </div>
  );
}

function fateOf({ killer, means }: Kill): string {
  if (means === KillMeans.crash) {
    return "You crashed";
  }
  return killer.isSelf ? "You blew yourself up" : `Killed by ${killer.name}`;
}

function FeedLine({ entry }: { entry: FeedEntry }): JSX.Element {
  if (entry.kind === HudNewsKind.wreck) {
    return (
      <li>
        <Party party={entry.killer} self="You" /> destroyed a{" "}
        <span class={TEAM_CLASSES[entry.team]}>{vehicleName(entry.vehicle, entry.team)}</span>
      </li>
    );
  }
  const { killer, victim, means } = entry;
  if (means === KillMeans.crash) {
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
  return <span class={TEAM_CLASSES[team]}>{isSelf ? self : name}</span>;
}
