import { HEAT_TICKS } from "@rookmarch/shared/night/heat";
import { Fate, NightPhase } from "@rookmarch/shared/night/night-state";
import { PuddleKind } from "@rookmarch/shared/night/puddles";
import { actOf } from "@rookmarch/shared/night/waves";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { JSX } from "preact";

import { actName } from "./act-names.ts";
import type { RecentNews } from "./hud-news.ts";
import type { HudHeat, HudNight, HudSurvivor } from "./night-hud-state.ts";
import type { Herald } from "./night-words.ts";
import { StorePanel } from "./store-panel.tsx";

type NightHudProps = {
  night: HudNight;
  /** What the night has just done to everybody. */
  omen: RecentNews["omen"];
};

/** How the night stands, and how everyone in it is doing. */
export function NightHud({ night, omen }: NightHudProps): JSX.Element {
  const self = night.survivors.find(({ isSelf }) => isSelf);
  return (
    <>
      <NightBar night={night} />
      {/* It stays in place behind an omen, or it would be announced once more afterwards. */}
      <Announcement
        key={night.phase === NightPhase.wave ? night.wave : -night.wave}
        herald={night.herald}
        isCovered={omen !== null}
      />
      {omen !== null && <Announcement key={`omen ${omen.number}`} herald={omen.herald} />}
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
          Pinned down! A friend has to hit it
        </p>
      )}
      <Survivors survivors={night.survivors} />
      {night.drinks.length > 0 && (
        <ul class="boosts" aria-label="What you have drunk">
          {night.drinks.map((drink) => (
            <li key={drink}>{drink}</li>
          ))}
        </ul>
      )}
      {night.heat !== null && <Heat heat={night.heat} />}
      {night.isAstray && (
        <p class="warning" role="alert">
          Everything out there belongs to the dead. Go back!
        </p>
      )}
      {night.store !== null && night.patient === null && <StorePanel store={night.store} />}
      {self !== undefined && self.fate === Fate.down && <Bleeding self={self} isRevived={night.isRevived} />}
    </>
  );
}

export function Announcement({ herald, isCovered = false }: { herald: Herald; isCovered?: boolean }): JSX.Element {
  const { title, text } = herald;
  return (
    <p class={isCovered ? "announcement covered" : "announcement"}>
      {title}
      {text !== null && <small>{text}</small>}
    </p>
  );
}

/** What a streak of kills is worth, and a fuse that burns down until some of it is lost. */
function Heat({ heat: { step, force, coolsAt } }: { heat: HudHeat }): JSX.Element {
  return (
    <output class={`heat step-${step}`} aria-label="Damage of your streak">
      <strong key={step}>×{force}</strong>
      <span key={`fuse ${coolsAt}`} class="fuse" style={{ animationDuration: `${HEAT_TICKS / TICKS_PER_SECOND}s` }} />
    </output>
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
      {/* Nobody is told how many there are. They hope for the morning, and that is all. */}
      <strong>Wave {wave}</strong>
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

export const FATE_CLASSES: Readonly<Record<Fate, string>> = {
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

type BleedingProps = { self: Pick<HudSurvivor, "seconds" | "revival" | "hasHope">; isRevived: boolean };

export function Bleeding({ self, isRevived }: BleedingProps): JSX.Element {
  const { seconds, revival } = self;
  return (
    <div class="bleeding" role="status">
      <p>You are down</p>
      {revival > 0 ? (
        <progress value={revival} aria-label="Getting up" />
      ) : (
        <p class="countdown">
          {wayUp(self, isRevived)}: {seconds}
        </p>
      )}
    </div>
  );
}

function wayUp({ hasHope }: BleedingProps["self"], isRevived: boolean): string {
  if (!hasHope) {
    return "Hold out until somebody helps you";
  }
  return isRevived ? "The Corpse Reviver is working" : "Kill one of the dead to get up again";
}

type NightResultProps = { night: HudNight; secondsLeft: number };

/** How a night has ended. */
export function NightResult({ night: { phase, wave }, secondsLeft }: NightResultProps): JSX.Element {
  return (
    <div class="result" role="status">
      <h1>{phase === NightPhase.dawn ? "Dawn" : "The night has won"}</h1>
      <p>
        {phase === NightPhase.dawn
          ? `You held out for ${wave} waves, and that was all of them`
          : `You held out until wave ${wave}`}
        . The next night begins {phase === NightPhase.dawn ? "at midnight" : `with ${actName(actOf(wave))}`} in{" "}
        {secondsLeft}
      </p>
    </div>
  );
}
