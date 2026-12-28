import { Fate, NightPhase } from "@rookmarch/shared/night/night-state";
import { PuddleKind } from "@rookmarch/shared/night/puddles";
import { DAWN_WAVE, hourOf } from "@rookmarch/shared/night/waves";
import type { JSX } from "preact";

import { hourName } from "./hour-names.ts";
import type { HudNight, HudSurvivor } from "./night-hud-state.ts";
import { StorePanel } from "./store-panel.tsx";

/** How the night stands, and how everyone in it is doing. */
export function NightHud({ night }: { night: HudNight }): JSX.Element {
  const self = night.survivors.find(({ isSelf }) => isSelf);
  return (
    <>
      <NightBar night={night} />
      {(night.phase === NightPhase.wave || night.phase === NightPhase.rest) && (
        <p key={night.phase === NightPhase.wave ? night.wave : -night.wave} class="announcement">
          {night.omen.title}
          {night.omen.text !== null && <small>{night.omen.text}</small>}
        </p>
      )}
      {night.heavies.length > 0 && (
        <div class="heavies">
          {night.heavies.map((heavy, index) => (
            // Two of the same kind may come together.
            <HeavyBar key={`${heavy.name} ${index}`} heavy={heavy} />
          ))}
        </div>
      )}
      {night.puddle !== null && <div class={`puddle ${PUDDLE_CLASSES[night.puddle]}`} />}
      {night.boons.length > 0 && <Boons boons={night.boons} />}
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
          Everything out there belongs to the dead. Go back!
        </p>
      )}
      {night.store !== null && night.patient === null && <StorePanel store={night.store} />}
      {self !== undefined && self.fate === Fate.down && <Bleeding self={self} hasSalts={night.hasSalts} />}
    </>
  );
}

const PUDDLE_CLASSES: Readonly<Record<PuddleKind, string>> = {
  [PuddleKind.bile]: "bile",
  [PuddleKind.fire]: "fire",
  [PuddleKind.frost]: "frost",
  [PuddleKind.blaze]: "fire",
};

/** What helps everybody, and for how long. */
function Boons({ boons }: Pick<HudNight, "boons">): JSX.Element {
  return (
    <ul class="boons" aria-label="What helps everybody">
      {boons.map(({ name, effect, seconds }) => (
        <li key={name}>
          <strong>{name}</strong> {effect} <span class="seconds">{seconds}</span>
        </li>
      ))}
    </ul>
  );
}

function NightBar({ night: { phase, wave, time, left, secondsToWave } }: { night: HudNight }): JSX.Element {
  return (
    <p class="night-bar">
      <strong>
        Wave {wave}
        <small> of {DAWN_WAVE}</small>
      </strong>
      <time>{time}</time>
      <output aria-label="The dead">{phase === NightPhase.wave ? `${left} left` : `in ${secondsToWave ?? 0}`}</output>
    </p>
  );
}

/** The health of a fight of its own. How to win it is only said at first. */
function HeavyBar({ heavy: { name, hint, share } }: { heavy: HudNight["heavies"][number] }): JSX.Element {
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
      <h1>{phase === NightPhase.dawn ? "Dawn" : "The night has won"}</h1>
      <p>
        {phase === NightPhase.dawn ? `You held out for all ${wave} waves` : `You held out until wave ${wave}`}. The next
        night begins {phase === NightPhase.dawn ? "at nightfall" : `with ${hourName(hourOf(wave))}`} in {secondsLeft}
      </p>
    </div>
  );
}
