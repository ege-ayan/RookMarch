import type { Soldier } from "@rookmarch/shared/combat/soldier";
import type { Area } from "@rookmarch/shared/maps/game-map";
import type { Position } from "@rookmarch/shared/movement/collision";
import { Fate, NightPhase, type NightState } from "@rookmarch/shared/night/night-state";
import { hasRation, RATIONS, Ration } from "@rookmarch/shared/night/rations";
import { POOL_METRES } from "@rookmarch/shared/night/zombie-kinds";
import type { PlayerPose } from "@rookmarch/shared/protocol/poses";
import type { RosterEntry } from "@rookmarch/shared/protocol/server-message";

import type { HudStore } from "../night/shopper.ts";
import { HEAVY_NAMES } from "./dead-names.ts";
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

/** What the player sees of a night. */
export type HudNight = {
  phase: NightPhase;
  wave: number;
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
  /** The player stands in what a drowned one has left. */
  isInPool: boolean;
  /** The largest of the dead, and what is left of its health. */
  heavy: { name: string; hint: string; share: number } | null;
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
  { phase, wave, left, endsAt, survivors, heavy, pools }: NightState,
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
    left,
    secondsToWave: phase === NightPhase.rest ? secondsUntil(endsAt) : null,
    survivors: people.map(withoutId),
    patient: patient === null ? null : withoutId(patient),
    boosts: boostsOf(soldier, survivors.find((one) => one.playerId === playerId)?.tuning ?? 0),
    hasSalts: hasRation(soldier.rations, Ration.salts),
    isPinned: soldier.isPinned,
    isInPool: soldier.isAlive && pools.some(({ place }) => isWithin(place, soldier.body.feet)),
    heavy: heavy === null ? null : { ...HEAVY_NAMES[heavy.kind], share: Math.ceil(heavy.share * 100) / 100 },
    isAstray: soldier.isAlive && !isInside(area, soldier.body.feet),
    store,
  };
}

function isWithin([x, y, z]: Position, feet: Position): boolean {
  return Math.hypot(feet[0] - x, feet[2] - z) < POOL_METRES && Math.abs(feet[1] - y) < 1.2;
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
