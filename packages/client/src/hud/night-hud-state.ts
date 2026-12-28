import type { Soldier } from "@rookmarch/shared/combat/soldier";
import type { Area } from "@rookmarch/shared/maps/game-map";
import type { Position } from "@rookmarch/shared/movement/collision";
import { Fate, NightPhase, type NightState, type Puddle } from "@rookmarch/shared/night/night-state";
import { PUDDLE_METRES, type PuddleKind } from "@rookmarch/shared/night/puddles";
import { hasRation, RATIONS, Ration } from "@rookmarch/shared/night/rations";
import { DAWN_WAVE, firstWaveOf, heaviesOf, hourOf, twistOf } from "@rookmarch/shared/night/waves";
import { isHeavy } from "@rookmarch/shared/night/zombie-kinds";
import type { PlayerPose } from "@rookmarch/shared/protocol/poses";
import type { RosterEntry } from "@rookmarch/shared/protocol/server-message";

import type { HudStore } from "../night/shopper.ts";
import { HEAVY_NAMES } from "./dead-names.ts";
import { hourName } from "./hour-names.ts";
import { BOON_NAMES, clockText, TWIST_NAMES } from "./night-words.ts";
import { RATION_NAMES, TUNING_NAMES } from "./store-names.ts";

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

/** What is said as a wave comes: that it is unlike others, or that somebody large is on their way. */
export type HudOmen = { title: string; text: string | null };

/** What the player sees of a night. */
export type HudNight = {
  phase: NightPhase;
  wave: number;
  /** On the church clock. */
  time: string;
  omen: HudOmen;
  left: number;
  /** Until the next wave, null while one goes on. */
  secondsToWave: number | null;
  survivors: readonly HudSurvivor[];
  /** Who could be helped up from here. */
  patient: HudSurvivor | null;
  /** What the player has eaten, and what the armourer has done for them. */
  boosts: readonly string[];
  hasSalts: boolean;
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
  { phase, wave, left, endsAt, survivors, heavies, puddles, boons }: NightState,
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
  return {
    phase,
    wave,
    time: clockText(wave),
    omen: omenOf(phase, wave),
    left,
    secondsToWave: phase === NightPhase.rest ? secondsUntil(endsAt) : null,
    survivors: people.map(withoutId),
    patient: patient === null ? null : withoutId(patient),
    boosts: boostsOf(soldier, survivors.find((one) => one.playerId === playerId)?.tuning ?? 0),
    hasSalts: hasRation(soldier.rations, Ration.salts),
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

/** What is to be known before a wave, or once it is over. */
function omenOf(phase: NightPhase, wave: number): HudOmen {
  const hour = hourOf(wave);
  const isNewHour = wave === firstWaveOf(hour);
  if (phase === NightPhase.rest) {
    const title = wave === 1 || isNewHour ? hourName(hour) : `Wave ${wave - 1} is over`;
    return { title, text: isNewHour ? `Hour ${hour} of the night` : null };
  }
  const twist = TWIST_NAMES[twistOf(wave)];
  if (twist !== null) {
    return { title: `Wave ${wave}: ${twist.name}`, text: twist.effect };
  }
  const coming = heaviesOf(wave).flatMap((kind) => (isHeavy(kind) ? [HEAVY_NAMES[kind].name] : []));
  const isLast = wave === DAWN_WAVE;
  const herald = `${new Intl.ListFormat("en").format(coming)} ${coming.length === 1 ? "is" : "are"} coming`;
  const text = coming.length === 0 ? null : herald;
  return { title: `Wave ${wave}`, text: isLast ? "Hold out until the sun rises" : text };
}

function isWithin({ kind, place: [x, y, z] }: Pick<Puddle, "kind" | "place">, feet: Position): boolean {
  return Math.hypot(feet[0] - x, feet[2] - z) < PUDDLE_METRES[kind] && Math.abs(feet[1] - y) < 1.2;
}

function boostsOf({ rations }: Soldier, tuning: number): string[] {
  const eaten = RATIONS.filter((ration) => hasRation(rations, ration)).map((ration) => RATION_NAMES[ration]);
  return tuning === 0 ? eaten : [TUNING_NAMES[tuning] ?? "", ...eaten];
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
