import type { Position } from "@rookmarch/shared/movement/collision";
import { Fate, NightPhase, type NightState } from "@rookmarch/shared/night/night-state";
import type { PlayerPose } from "@rookmarch/shared/protocol/poses";
import type { RosterEntry } from "@rookmarch/shared/protocol/server-message";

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
};

type Surroundings = {
  playerId: number;
  /** Null for someone who cannot help anybody now. */
  feet: Position | null;
  poses: readonly PlayerPose[];
  roster: ReadonlyMap<number, RosterEntry>;
  secondsUntil: (tick: number) => number;
};

export function hudNight(
  { phase, wave, left, endsAt, survivors }: NightState,
  { playerId, feet, poses, roster, secondsUntil }: Surroundings,
): HudNight {
  const people = survivors.map(({ playerId: id, points, fate, until, revival }) => ({
    id,
    name: roster.get(id)?.name ?? "Someone",
    isSelf: id === playerId,
    points,
    fate,
    seconds: fate === Fate.down ? secondsUntil(until) : 0,
    revival: Math.round(revival * 20) / 20,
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
  };
}

function withoutId({ id: _, ...person }: HudSurvivor & { id: number }): HudSurvivor {
  return person;
}

function distance(one: Position, other: Position): number {
  return Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]);
}
