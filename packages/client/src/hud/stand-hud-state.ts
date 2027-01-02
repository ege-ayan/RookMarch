import { BEARINGS, type Bearing } from "@rookmarch/shared/last-stand/bearing";
import { PURSUIT, pushAt } from "@rookmarch/shared/last-stand/pushes";
import { type Defender, StandPhase, type StandState } from "@rookmarch/shared/last-stand/stand-state";
import type { Position } from "@rookmarch/shared/movement/collision";
import { Fate } from "@rookmarch/shared/night/night-state";
import type { PlayerPose } from "@rookmarch/shared/protocol/poses";
import type { RosterEntry } from "@rookmarch/shared/protocol/server-message";

import type { HudDevice, HudTools } from "../last-stand/builder.ts";
import type { Herald } from "./night-words.ts";

/** Whoever is this near to someone who is down can help them up, in metres. */
const HELPING_METRES = 2.2;
/** Numbers that change all the time are told in so many steps to a full turn, and to a whole. */
const STEPS = { turn: 72, revival: 20 } as const;

const BEARING_NAMES: readonly string[] = [
  ...["north", "north-east", "east", "south-east"],
  ...["south", "south-west", "west", "north-west"],
];

export type HudDefender = {
  name: string;
  isSelf: boolean;
  fate: Fate;
  /** Until someone who is down dies. */
  seconds: number;
  /** How far they have been helped up, from 0 to 1. */
  revival: number;
  /** Down, but may get up without a friend. */
  hasHope: boolean;
};

/** What the player sees of a last stand. */
export type HudStand = {
  phase: StandPhase;
  push: number;
  position: string;
  herald: Herald;
  rushes: number;
  /** Until the next rush, null when none follows in this push. */
  secondsToRush: number | null;
  /** Until the phase ends, and until the sun rises. */
  secondsLeft: number;
  secondsToDawn: number;
  /** Where the dead come from, and how far to the right of where the player looks that is, in radians. */
  sides: readonly { name: string; turn: number }[];
  /** How far the position is overrun, from 0 to 1. */
  overrun: number;
  defenders: readonly HudDefender[];
  /** Whether the player is down themselves, and can do nothing with any key. */
  isDown: boolean;
  /** What everybody together has to build with. */
  parts: number;
  /** What the player could set up, and what stands within their reach. */
  tools: HudTools | null;
  device: HudDevice | null;
  /** Who could be helped up from here. */
  patient: HudDefender | null;
};

type Surroundings = {
  playerId: number;
  position: string;
  tools: HudTools | null;
  device: HudDevice | null;
  /** Null for someone who cannot help anybody now. */
  feet: Position | null;
  /** In radians, to the left from the north. */
  yaw: number;
  poses: readonly Pick<PlayerPose, "id" | "feet">[];
  roster: ReadonlyMap<number, RosterEntry>;
  secondsUntil: (tick: number) => number;
};

export function hudStand(state: StandState, surroundings: Surroundings): HudStand {
  const { phase, push, endsAt, dawnAt, bearings, rushes, rushAt, overrun, parts, defenders } = state;
  const { playerId, position, tools, device, feet, yaw, poses, roster, secondsUntil } = surroundings;
  const shown = (one: Defender): HudDefender => ({
    name: roster.get(one.playerId)?.name ?? "Someone",
    isSelf: one.playerId === playerId,
    fate: one.fate,
    seconds: one.fate === Fate.down ? secondsUntil(one.until) : 0,
    revival: Math.round(one.revival * STEPS.revival) / STEPS.revival,
    hasHope: one.hasHope,
  });
  const patient = defenders.find((one) => {
    const pose = poses.find(({ id }) => id === one.playerId);
    const isOther = one.playerId !== playerId && one.fate === Fate.down;
    return isOther && pose !== undefined && feet !== null && distance(pose.feet, feet) < HELPING_METRES;
  });
  return {
    ...{ phase, push, position, overrun, rushes, parts, tools, device },
    secondsToRush: rushAt === 0 ? null : secondsUntil(rushAt),
    herald: heraldOf(state, position),
    secondsLeft: secondsUntil(endsAt),
    secondsToDawn: secondsUntil(dawnAt),
    sides: bearings.map((bearing) => ({ name: nameOf(bearing), turn: turnTo(bearing, yaw) })),
    defenders: defenders.map(shown),
    isDown: defenders.some((one) => one.playerId === playerId && one.fate === Fate.down),
    patient: patient === undefined ? null : shown(patient),
  };
}

/** What is to be known before a push, or as a rush comes. */
function heraldOf({ phase, push, bearings, rushes, drop }: StandState, position: string): Herald {
  const from = `from ${listed(bearings.map((bearing) => `the ${nameOf(bearing)}`))}`;
  switch (phase) {
    case StandPhase.preparation:
      return { title: `Hold the ${position}`, text: `They will come ${from}. Build what you can` };
    case StandPhase.push:
      return { title: rushNamed(push, rushes), text: `They come ${from}` };
    case StandPhase.march:
      return {
        title: PURSUIT.name,
        text: `Get to the ${position}${drop === null ? "" : ". Supplies come down on the way"}`,
      };
    case StandPhase.lost:
    case StandPhase.dawn:
      return { title: "", text: null };
  }
}

/** Nobody has come yet when a push has just begun, but everybody knows who will. */
function rushNamed(push: number, rushes: number): string {
  return pushAt(push).rushes[Math.max(0, rushes - 1)]?.name ?? "";
}

function nameOf(bearing: Bearing): string {
  return BEARING_NAMES[bearing] ?? "";
}

/** One, two or more of something, as somebody would say it. */
function listed(names: readonly string[]): string {
  const [last = "", ...others] = names.toReversed();
  return others.length === 0 ? last : `${others.toReversed().join(", ")} and ${last}`;
}

function turnTo(bearing: Bearing, yaw: number): number {
  const turns = bearing / BEARINGS.length + yaw / (Math.PI * 2);
  return ((Math.round(turns * STEPS.turn) % STEPS.turn) / STEPS.turn) * Math.PI * 2;
}

function distance(one: Position, other: Position): number {
  return Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]);
}
