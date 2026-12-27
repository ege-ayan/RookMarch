import { Fate, NightPhase } from "@rookmarch/shared/night/night-state";
import type { JSX } from "preact";

import type { HudNight, HudSurvivor } from "./night-hud-state.ts";
import { StorePanel } from "./store-panel.tsx";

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
      {night.heavy !== null && <HeavyBar heavy={night.heavy} />}
      {night.isInPool && <div class="bile" />}
      {night.isPinned && self?.fate === Fate.up && (
        <p class="warning pinned" role="alert">
          {night.survivors.length > 1 ? "Pinned down! A friend has to hit it" : "Pinned down! You are shaking it off"}
        </p>
      )}
      <Survivors survivors={night.survivors} />
      {night.boosts.length > 0 && (
        <ul class="boosts" aria-label="What makes you stronger">
          {night.boosts.map((boost) => (
            <li key={boost}>{boost}</li>
          ))}
        </ul>
      )}
      {night.isAstray && (
        <p class="warning" role="alert">
          The fields belong to the dead. Go back to the village!
        </p>
      )}
      {night.store !== null && night.patient === null && <StorePanel store={night.store} />}
      {self !== undefined && self.fate === Fate.down && <Bleeding self={self} hasSalts={night.hasSalts} />}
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

/** The health of a fight of its own. How to win it is only said at first. */
function HeavyBar({ heavy: { name, hint, share } }: { heavy: NonNullable<HudNight["heavy"]> }): JSX.Element {
  return (
    <div class="heavy">
      <strong>{name}</strong>
      <meter value={share} aria-label={name} />
      <p>{hint}</p>
    </div>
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

type BleedingProps = { self: HudSurvivor; hasSalts: boolean };

function Bleeding({ self, hasSalts }: BleedingProps): JSX.Element {
  const { seconds, revival } = self;
  return (
    <div class="bleeding" role="status">
      <p>You are down</p>
      {revival > 0 ? (
        <progress value={revival} aria-label="Getting up" />
      ) : (
        <p class="countdown">
          {wayUp(self, hasSalts)}: {seconds}
        </p>
      )}
    </div>
  );
}

function wayUp({ hasHope }: HudSurvivor, hasSalts: boolean): string {
  if (!hasHope) {
    return "Hold out until somebody helps you";
  }
  return hasSalts ? "The smelling salts are working" : "Kill one of the dead to get up again";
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
