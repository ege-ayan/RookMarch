import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { HitPart, KillMeans } from "@rookmarch/shared/protocol/server-message";
import { FULL_TANK_HEALTH, Seat } from "@rookmarch/shared/vehicles/tank";
import type { JSX } from "preact";

import { type FeedEntry, HudNewsKind, type KillParty, type RecentNews } from "./hud-news.ts";
import type { HudState, HudWeapon } from "./hud-state.ts";
import { TANK_NAMES, TEAM_CLASSES } from "./team-names.ts";

const WEAPON_NAMES: Readonly<Record<Weapon, string>> = {
  [Weapon.rifle]: "Rifle",
  [Weapon.launcher]: "Rocket launcher",
  [Weapon.machineGun]: "Machine gun",
  [Weapon.cannon]: "Main gun",
};

const DEEDS: Readonly<Record<KillMeans, string>> = {
  [KillMeans.shot]: "shot",
  [KillMeans.headshot]: "shot in the head",
  [KillMeans.blast]: "blew up",
  [KillMeans.crush]: "ran over",
};

const SEAT_NAMES: Readonly<Record<Seat, string>> = { [Seat.driver]: "drive", [Seat.gunner]: "man the machine gun" };

/** Everything drawn over the picture while playing. */
export function Hud({ state, news }: { state: HudState; news: RecentNews }): JSX.Element {
  const isAlive = state.respawnSeconds === null;
  // A driver sees where the gun points, and aims with the crosshair through the sight as well.
  const hasCrosshair = isAlive && (!state.isAiming || state.tank !== null);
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

function Vitals({ state: { health, weapon, tank } }: { state: HudState }): JSX.Element {
  return (
    <>
      {tank !== null && (
        <output class={tank.health <= FULL_TANK_HEALTH * 0.4 ? "tank low" : "tank"} aria-label="Tank">
          <span class="bar" style={{ width: `${(tank.health / FULL_TANK_HEALTH) * 100}%` }} />
          <span class="amount">Tank {tank.health}</span>
        </output>
      )}
      <output class={health <= 35 ? "vital health low" : "vital health"} aria-label="Health">
        {health}
      </output>
      <span class="weapon">{WEAPON_NAMES[weapon.weapon]}</span>
      <Rounds weapon={weapon} />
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
function Hint({ state: { team, tank, seatInReach } }: { state: HudState }): JSX.Element | null {
  if (tank !== null) {
    const isDriving = tank.seat === Seat.driver;
    return (
      <p class="hint">
        <kbd>E</kbd> Get out
        {!tank.hasCompany && (
          <>
            {" "}
            <kbd>{isDriving ? "2" : "1"}</kbd> {isDriving ? "Machine gun" : "Drive"}
          </>
        )}
      </p>
    );
  }
  return seatInReach === null ? null : (
    <p class="hint">
      <kbd>E</kbd> Get into the {TANK_NAMES[team]} to {SEAT_NAMES[seatInReach]}
    </p>
  );
}

function Fallen({ seconds, feed }: { seconds: number; feed: readonly FeedEntry[] }): JSX.Element {
  const last = feed.findLast((entry) => entry.kind === HudNewsKind.kill && entry.victim.isSelf);
  return (
    <div class="fallen">
      <p>{last === undefined ? "You fell" : fateBy(last.killer)}</p>
      <p class="countdown">Back in {seconds}</p>
    </div>
  );
}

function fateBy(killer: KillParty): string {
  return killer.isSelf ? "You blew yourself up" : `Killed by ${killer.name}`;
}

function FeedLine({ entry }: { entry: FeedEntry }): JSX.Element {
  if (entry.kind === HudNewsKind.wreck) {
    return (
      <li>
        <Party party={entry.killer} self="You" /> destroyed a{" "}
        <span class={TEAM_CLASSES[entry.team]}>{TANK_NAMES[entry.team]}</span>
      </li>
    );
  }
  const { killer, victim, means } = entry;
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
