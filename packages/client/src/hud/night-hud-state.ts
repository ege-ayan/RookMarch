import type { Soldier } from "@rookmarch/shared/combat/soldier";
import type { Area } from "@rookmarch/shared/maps/game-map";
import type { Position } from "@rookmarch/shared/movement/collision";
import { DRINKS, Drink, hasDrink } from "@rookmarch/shared/night/drinks";
import { heatForce } from "@rookmarch/shared/night/heat";
import { Fate, NightPhase, type NightState, type Puddle, type Survivor } from "@rookmarch/shared/night/night-state";
import { Omen } from "@rookmarch/shared/night/omens";
import { PUDDLE_METRES, type PuddleKind } from "@rookmarch/shared/night/puddles";
import { actOf, firstWaveOf } from "@rookmarch/shared/night/waves";
import { isHeavy } from "@rookmarch/shared/night/zombie-kinds";
import type { PlayerPose } from "@rookmarch/shared/protocol/poses";
import type { RosterEntry } from "@rookmarch/shared/protocol/server-message";

import { type HudStore, polishInHand } from "../night/shopper.ts";
import { actName } from "./act-names.ts";
import { HEAVY_NAMES } from "./dead-names.ts";
import { BOON_NAMES, clockText, DAWN_TIME, type Herald, waveHerald } from "./night-words.ts";
import { DRINK_NAMES } from "./store-names.ts";

/** Whoever is this near to someone who is down can help them up, in metres. */
const HELPING_METRES = 2.2;

export type HudSurvivor = {
  name: string;
  isSelf: boolean;
  points: number;
  fate: Fate;
  /** Until someone who is down dies. */
  seconds: number;
  /** How far they have been helped up, from 0 to 1. */
  revival: number;
  /** Down, but may get up without a friend. */
  hasHope: boolean;
};

/** A streak of kills. `force` is how much harder the player hits because of it. */
export type HudHeat = { step: number; force: number; coolsAt: number };

/** What the player sees of a night. */
export type HudNight = {
  phase: NightPhase;
  wave: number;
  /** On the hotel clock. */
  time: string;
  herald: Herald;
  left: number;
  /** Until the next wave, null while one goes on. */
  secondsToWave: number | null;
  survivors: readonly HudSurvivor[];
  /** Who could be helped up from here. */
  patient: HudSurvivor | null;
  /** What the player has drunk. */
  drinks: readonly string[];
  /** Gets up by themselves. */
  isRevived: boolean;
  /** How often the weapon in the player's hands has been polished. */
  polish: number;
  /** Null for whoever has not killed anybody for a while. */
  heat: HudHeat | null;
  /** One of the dead holds the player down. */
  isPinned: boolean;
  /** What the player stands in that burns, bites or freezes. */
  puddle: PuddleKind | null;
  /** The largest of the dead, and what is left of the health of each. */
  heavies: readonly { name: string; hint: string; share: number }[];
  /** What helps everybody now, and for how many seconds. */
  boons: readonly { name: string; effect: string; seconds: number }[];
  /** The player is out in the fields, where the dead are everywhere. */
  isAstray: boolean;
  /** The one that the player stands in front of. */
  store: HudStore | null;
};

type Surroundings = {
  playerId: number;
  soldier: Soldier;
  /** Null for someone who cannot help anybody now. */
  feet: Position | null;
  area: Area;
  store: HudStore | null;
  poses: readonly PlayerPose[];
  roster: ReadonlyMap<number, RosterEntry>;
  secondsUntil: (tick: number) => number;
};

export function hudNight(
  { phase, wave, left, endsAt, omen, survivors, heavies, puddles, boons }: NightState,
  { playerId, soldier, feet, area, store, poses, roster, secondsUntil }: Surroundings,
): HudNight {
  const people = survivors.map(({ playerId: id, points, fate, until, revival, hasHope }) => ({
    id,
    name: roster.get(id)?.name ?? "Someone",
    isSelf: id === playerId,
    points,
    fate,
    seconds: fate === Fate.down ? secondsUntil(until) : 0,
    revival: Math.round(revival * 20) / 20,
    hasHope,
  }));
  const isInReach = (id: number): boolean => {
    const pose = poses.find((one) => one.id === id);
    return pose !== undefined && feet !== null && distance(pose.feet, feet) < HELPING_METRES;
  };
  const patient = people.find(({ id, fate, isSelf }) => fate === Fate.down && !isSelf && isInReach(id)) ?? null;
  const self = survivors.find((one) => one.playerId === playerId);
  return {
    phase,
    wave,
    time: omen.kind === Omen.falseDawn || phase === NightPhase.dawn ? DAWN_TIME : clockText(wave),
    herald: heraldOf(phase, wave),
    left,
    secondsToWave: phase === NightPhase.rest ? secondsUntil(endsAt) : null,
    survivors: people.map(withoutId),
    patient: patient === null ? null : withoutId(patient),
    drinks: DRINKS.filter((drink) => hasDrink(soldier.drinks, drink)).map((drink) => DRINK_NAMES[drink]),
    isRevived: hasDrink(soldier.drinks, Drink.corpseReviver),
    polish: self === undefined ? 0 : polishInHand(soldier, self),
    heat: self === undefined || self.heat === 0 ? null : heatOf(self),
    isPinned: soldier.isPinned,
    puddle: soldier.isAlive ? (puddles.find((puddle) => isWithin(puddle, soldier.body.feet))?.kind ?? null) : null,
    heavies: heavies.flatMap(({ kind, share }) => {
      return isHeavy(kind) ? [{ ...HEAVY_NAMES[kind], share: Math.ceil(share * 100) / 100 }] : [];
    }),
    boons: boons.map(({ kind, until }) => ({ ...BOON_NAMES[kind], seconds: secondsUntil(until) })),
    isAstray: soldier.isAlive && !isInside(area, soldier.body.feet),
    store,
  };
}

/** What is to be known before a wave, or as it comes. */
function heraldOf(phase: NightPhase, wave: number): Herald {
  if (phase === NightPhase.wave) {
    return waveHerald(wave);
  }
  const act = actOf(wave);
  return wave === firstWaveOf(act)
    ? { title: actName(act), text: `Act ${act} of the night` }
    : { title: "It is quiet again", text: null };
}

function heatOf({ heat, coolsAt }: Survivor): HudHeat {
  return { step: heat, force: heatForce(heat), coolsAt };
}

function isWithin({ kind, place: [x, y, z] }: Pick<Puddle, "kind" | "place">, feet: Position): boolean {
  return Math.hypot(feet[0] - x, feet[2] - z) < PUDDLE_METRES[kind] && Math.abs(feet[1] - y) < 1.2;
}

function isInside({ x, z, width, depth }: Area, [east, , south]: Position): boolean {
  return east >= x && east <= x + width && south >= z && south <= z + depth;
}

function withoutId({ id: _, ...person }: HudSurvivor & { id: number }): HudSurvivor {
  return person;
}

function distance(one: Position, other: Position): number {
  return Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]);
}
