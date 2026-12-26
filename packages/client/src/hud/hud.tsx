import { RIFLE } from "@rookmarch/shared/combat/rifle";
import type { JSX } from "preact";

import type { Kill, KillParty, RecentNews } from "./hud-news.ts";
import { TEAM_CLASSES } from "./team-names.ts";

/** What the player always sees of their own soldier. */
export type HudState = {
  health: number;
  rounds: number;
  isReloading: boolean;
  isAiming: boolean;
  /** Seconds until the player is back in the match, null while they live. */
  respawnSeconds: number | null;
};

/** Everything drawn over the picture while playing. */
export function Hud({ state, news }: { state: HudState; news: RecentNews }): JSX.Element {
  const isAlive = state.respawnSeconds === null;
  return (
    <>
      {isAlive && !state.isAiming && <div class="crosshair" />}
      {news.hit !== null && (
        <div key={`hit ${news.hit.number}`} class={news.hit.isKill ? "hit-marker kill" : "hit-marker"} />
      )}
      {news.hurt !== null && (
        <div key={`hurt ${news.hurt.number}`} class="hurt" style={{ rotate: `${news.hurt.angle}rad` }} />
      )}
      <ol class="kills">
        {news.kills.map((kill) => (
          <KillLine key={kill.number} kill={kill} />
        ))}
      </ol>
      {state.respawnSeconds === null ? (
        <Vitals state={state} />
      ) : (
        <Fallen seconds={state.respawnSeconds} kills={news.kills} />
      )}
    </>
  );
}

function Vitals({ state: { health, rounds, isReloading } }: { state: HudState }): JSX.Element {
  return (
    <>
      <output class={health <= 35 ? "vital health low" : "vital health"} aria-label="Health">
        {health}
      </output>
      <output class={rounds <= 2 ? "vital rounds low" : "vital rounds"} aria-label="Rounds">
        {isReloading ? "Reloading" : `${rounds}/${RIFLE.magazine}`}
      </output>
    </>
  );
}

function Fallen({ seconds, kills }: { seconds: number; kills: readonly Kill[] }): JSX.Element {
  const last = kills.findLast(({ victim }) => victim.isSelf);
  return (
    <div class="fallen">
      <p>{last === undefined ? "You fell" : `Shot by ${last.killer.name}`}</p>
      <p class="countdown">Back in {seconds}</p>
    </div>
  );
}

function KillLine({ kill: { killer, victim, isHeadshot } }: { kill: Kill }): JSX.Element {
  return (
    <li>
      <Party party={killer} self="You" /> {isHeadshot ? "shot in the head" : "shot"} <Party party={victim} self="you" />
    </li>
  );
}

/** `self` is what the player at this computer is called instead of their name. */
function Party({ party: { name, team, isSelf }, self }: { party: KillParty; self: string }): JSX.Element {
  return <span class={TEAM_CLASSES[team]}>{isSelf ? self : name}</span>;
}
