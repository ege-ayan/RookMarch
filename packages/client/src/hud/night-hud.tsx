import { Fate, NightPhase } from "@rookmarch/shared/night/night-state";
import type { JSX } from "preact";

import type { HudNight, HudSurvivor } from "./night-hud-state.ts";

/** How the night stands, and how everyone in it is doing. */
export function NightHud({ night }: { night: HudNight }): JSX.Element {
  const self = night.survivors.find(({ isSelf }) => isSelf);
  return (
    <>
      <NightBar night={night} />
      {night.phase === NightPhase.wave && (
        <p key={night.wave} class="announcement">
          Wave {night.wave}
        </p>
      )}
      {night.phase === NightPhase.rest && night.wave > 1 && (
        <p key={-night.wave} class="announcement">
          Wave {night.wave - 1} is over
        </p>
      )}
      <Survivors survivors={night.survivors} />
      {self !== undefined && self.fate === Fate.down && <Bleeding self={self} />}
    </>
  );
}

function NightBar({ night: { phase, wave, left, secondsToWave } }: { night: HudNight }): JSX.Element {
  return (
    <p class="night-bar">
      <strong>Wave {wave}</strong>
      <output aria-label="The dead">{phase === NightPhase.wave ? `${left} left` : `in ${secondsToWave ?? 0}`}</output>
    </p>
  );
}

const FATE_CLASSES: Readonly<Record<Fate, string>> = {
  [Fate.up]: "",
  [Fate.down]: "down",
  [Fate.dead]: "dead",
};

function Survivors({ survivors }: { survivors: readonly HudSurvivor[] }): JSX.Element {
  return (
    <dl class="survivors">
      {survivors.map(({ name, isSelf, points, fate, seconds }) => (
        <>
          <dt class={fate === Fate.up && isSelf ? "self" : FATE_CLASSES[fate]}>
            {name}
            {fate === Fate.down && ` is down, ${seconds}`}
          </dt>
          <dd>{points}</dd>
        </>
      ))}
    </dl>
  );
}

function Bleeding({ self: { seconds, revival } }: { self: HudSurvivor }): JSX.Element {
  return (
    <div class="bleeding" role="status">
      <p>You are down</p>
      {revival > 0 ? (
        <progress value={revival} aria-label="Getting up" />
      ) : (
        <p class="countdown">Hold out until somebody helps you: {seconds}</p>
      )}
    </div>
  );
}

type NightResultProps = { night: HudNight; secondsLeft: number };

/** How a night has ended. */
export function NightResult({ night: { phase, wave }, secondsLeft }: NightResultProps): JSX.Element {
  return (
    <div class="result" role="status">
      <h1>{phase === NightPhase.dawn ? "Dawn" : "The dead have the village"}</h1>
      <p>
        {phase === NightPhase.dawn ? `You held out for all ${wave} waves` : `You held out until wave ${wave}`}. Next
        night in {secondsLeft}
      </p>
    </div>
  );
}
