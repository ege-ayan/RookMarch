import { BEARINGS, type Bearing, bearingOf } from "@rookmarch/shared/last-stand/bearing";
import type { StandChoice } from "@rookmarch/shared/last-stand/choices";
import { Condition } from "@rookmarch/shared/last-stand/conditions";
import { Fate } from "@rookmarch/shared/last-stand/fate";
import { type Find, type Finds, listFinds, NO_FINDS } from "@rookmarch/shared/last-stand/finds";
import { metresBetween, positionOn } from "@rookmarch/shared/last-stand/positions";
import { isLastOfNight, nightOf, PUSHES_PER_NIGHT, RushKind } from "@rookmarch/shared/last-stand/pushes";
import { type Defender, StandPhase, type StandState } from "@rookmarch/shared/last-stand/stand-state";
import type { MapId } from "@rookmarch/shared/maps/game-map";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerPose } from "@rookmarch/shared/protocol/poses";
import type { RosterEntry } from "@rookmarch/shared/protocol/server-message";

import type { HudDevice, HudTools } from "../last-stand/builder.ts";
import { CONDITION_WORDS, FIND_WORDS, RUSH_NAMES, type Words } from "../last-stand/stand-words.ts";

/** Whoever is this near to someone who is down can help them up, in metres. */
const HELPING_METRES = 2.2;
/** Numbers that change all the time are told in so many steps to a full turn, and to a whole. */
const STEPS = { turn: 72, revival: 20 } as const;

const BEARING_NAMES: readonly string[] = [
  ...["north", "north-east", "east", "south-east"],
  ...["south", "south-west", "west", "north-west"],
];

/** Something that is said in large letters. */
export type Herald = { title: string; text: string | null };

export type HudDefender = {
  id: number;
  name: string;
  isSelf: boolean;
  fate: Fate;
  /** Until someone who is down dies. */
  seconds: number;
  /** How far they have been helped up, from 0 to 1. */
  revival: number;
  /** Down, but may get up without a friend. */
  hasHope: boolean;
  finds: readonly HudFound[];
};

/** Something that somebody has found. */
export type HudFound = Words & { find: Find };

/** The number keys below this one are for weapons. */
const FIRST_CHOICE_KEY = 4;

/** Something that people can decide on once a position has held. */
export type HudChoice = {
  key: number;
  name: string;
  /** How far that is, and how far to the right of where the player looks. Null for staying. */
  road: { metres: number; turn: number } | null;
  /** What is different there. */
  condition: Words;
  isHarder: boolean;
  boxes: number;
  /** Who wants it, and whether the player does. */
  voters: readonly { id: number; name: string; isSelf: boolean }[];
  isOwn: boolean;
};

/** Something that the player can take, with the number key for it. */
export type HudFind = HudFound & { key: number };

/** What the player sees of a last stand. */
export type HudStand = {
  phase: StandPhase;
  /** Counted from the beginning, and within its night. */
  push: number;
  night: number;
  /** How many pushes have been held altogether. */
  held: number;
  pushOfNight: number;
  position: string;
  /** What is different there, null if nothing is. */
  condition: Words | null;
  /** Nothing for as long as the player still has something to take. */
  choices: readonly HudChoice[];
  offer: readonly HudFind[];
  /** What the player has found. */
  finds: readonly HudFound[];
  herald: Herald;
  rushes: number;
  /** Until the next rush, null when none follows in this push. */
  secondsToRush: number | null;
  /** Until the phase ends. */
  secondsLeft: number;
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
  /** The friend who could be here first, for somebody who is down. Null while nobody else stands. */
  nearest: { name: string; metres: number; turn: number } | null;
  /** The names of all positions since the beginning, as far as the player was there. The last one is that of now. */
  path: readonly string[];
};

type Surroundings = {
  playerId: number;
  map: MapId;
  tools: HudTools | null;
  device: HudDevice | null;
  /** Null for someone who cannot help anybody now. */
  feet: Position | null;
  /** Where the player is in any case. */
  place: Position;
  /** The numbers of all positions so far. */
  path: readonly number[];
  /** In radians, to the left from the north. */
  yaw: number;
  poses: readonly Pick<PlayerPose, "id" | "feet">[];
  roster: ReadonlyMap<number, RosterEntry>;
  secondsUntil: (tick: number) => number;
};

export function hudStand(state: StandState, surroundings: Surroundings): HudStand {
  const { phase, push, held, endsAt, bearings, rushes, rushAt, overrun, parts, defenders } = state;
  const { playerId, map, tools, device, feet, yaw, poses, roster, path, secondsUntil } = surroundings;
  const position = positionOn(map, state.position).name;
  const shown = (one: Defender): HudDefender => ({
    id: one.playerId,
    name: roster.get(one.playerId)?.name ?? "Someone",
    isSelf: one.playerId === playerId,
    fate: one.fate,
    seconds: one.fate === Fate.down ? secondsUntil(one.until) : 0,
    revival: Math.round(one.revival * STEPS.revival) / STEPS.revival,
    hasHope: one.hasHope,
    finds: foundOf(one.finds),
  });
  const { offer, finds } = defenders.find((one) => one.playerId === playerId) ?? { offer: NO_FINDS, finds: NO_FINDS };
  const hasToTake = offer !== NO_FINDS;
  const patient = defenders.find((one) => {
    const pose = poses.find(({ id }) => id === one.playerId);
    const isOther = one.playerId !== playerId && one.fate === Fate.down;
    return isOther && pose !== undefined && feet !== null && distance(pose.feet, feet) < HELPING_METRES;
  });
  return {
    path: path.map((number) => positionOn(map, number).name),
    nearest: nearestFriend(state, surroundings),
    ...{ phase, push, held, position, overrun, rushes, parts, tools, device },
    night: nightOf(push),
    pushOfNight: ((push - 1) % PUSHES_PER_NIGHT) + 1,
    condition: CONDITION_WORDS[state.condition],
    choices: hasToTake ? [] : state.choices.map((choice, index) => shownChoice(choice, index, state, surroundings)),
    offer: foundOf(offer).map((found, index) => ({ key: index + FIRST_CHOICE_KEY, ...found })),
    finds: foundOf(finds),
    secondsToRush: rushAt === 0 ? null : secondsUntil(rushAt),
    herald: heraldOf(state, position),
    secondsLeft: secondsUntil(endsAt),
    sides: bearings.map((bearing) => ({ name: nameOf(bearing), turn: turnTo(bearing, yaw) })),
    defenders: defenders.map(shown),
    isDown: defenders.some((one) => one.playerId === playerId && one.fate === Fate.down),
    patient: patient === undefined ? null : shown(patient),
  };
}

function foundOf(finds: Finds): HudFound[] {
  return listFinds(finds).map((find) => ({ find, ...FIND_WORDS[find] }));
}

/** Whoever stands and is nearest to the player, with the way to them. */
function nearestFriend(
  { defenders }: StandState,
  { playerId, place, yaw, poses, roster }: Surroundings,
): HudStand["nearest"] {
  const [nearest] = poses
    .filter(({ id }) => defenders.some((one) => one.playerId === id && id !== playerId && one.fate === Fate.up))
    .map(({ id, feet }) => ({ id, feet, metres: distance(feet, place) }))
    .toSorted((one, other) => one.metres - other.metres);
  if (nearest === undefined) {
    return null;
  }
  const [x, , z] = nearest.feet;
  return {
    name: roster.get(nearest.id)?.name ?? "Someone",
    metres: Math.round(nearest.metres),
    turn: inSteps(Math.atan2(x - place[0], place[2] - z) / (Math.PI * 2), yaw),
  };
}

function shownChoice(
  { goal, condition, boxes }: StandChoice,
  index: number,
  { position, defenders }: StandState,
  { map, yaw, playerId, roster }: Surroundings,
): HudChoice {
  const voters = defenders.filter(({ vote }) => vote === index).map((one) => one.playerId);
  const common = {
    ...{ key: index + FIRST_CHOICE_KEY, boxes, isHarder: condition !== Condition.none },
    voters: voters.map((id) => ({ id, name: roster.get(id)?.name ?? "Someone", isSelf: id === playerId })),
    isOwn: voters.includes(playerId),
  };
  if (goal === null) {
    const end = { name: "Ends the stand", effect: "You win and keep this night. Takes more than half" };
    return { ...common, name: "Wait for the sun", road: null, condition: end };
  }
  const [here, there] = [positionOn(map, position).at, positionOn(map, goal)];
  const words = CONDITION_WORDS[condition];
  return {
    ...common,
    name: there.name,
    road: {
      metres: Math.round(metresBetween(here, there.at)),
      turn: turnTo(bearingOf(there.at[0] - here[0], there.at[1] - here[1]), yaw),
    },
    condition: words ?? { name: "Quiet", effect: "Nothing out of the ordinary" },
  };
}

/** The number of the choice that this key stands for at a crossroads, or null. */
export function choiceOf(key: number, { choices }: Pick<StandState, "choices">): number | null {
  const index = key - FIRST_CHOICE_KEY;
  return choices[index] === undefined ? null : index;
}

/** Which of the finds that are offered this key stands for, or null. */
export function findOf(key: number, offer: Finds): Find | null {
  return listFinds(offer)[key - FIRST_CHOICE_KEY] ?? null;
}

/** What is to be known before a push, or as a rush comes. */
function heraldOf(state: StandState, position: string): Herald {
  const { phase, push, bearings, rush, drop, condition } = state;
  const isKnown = bearings.length > 0;
  const from = `from ${listed(bearings.map((bearing) => `the ${nameOf(bearing)}`))}`;
  switch (phase) {
    case StandPhase.preparation:
      return {
        title: "Build what you can",
        text: isKnown ? null : "Nobody knows from where they will come",
      };
    case StandPhase.push:
      return { title: RUSH_NAMES[rush], text: isKnown ? `They come ${from}` : "They could come from anywhere" };
    case StandPhase.crossroads:
      return {
        title: isLastOfNight(push) ? `Night ${nightOf(push)} has held` : `The ${position} has held`,
        text: null,
      };
    case StandPhase.march:
      return {
        title: RUSH_NAMES[RushKind.pursuit],
        text: [
          `Get to the ${position}`,
          ...(condition === Condition.none ? [] : [CONDITION_WORDS[condition]?.effect]),
          ...(drop === null ? [] : ["Supplies come down on the way"]),
        ].join(". "),
      };
    case StandPhase.lost:
    case StandPhase.dawn:
      return { title: "", text: null };
  }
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
  return inSteps(bearing / BEARINGS.length, yaw);
}

/** `clockwise` is counted from the north, in whole turns. */
function inSteps(clockwise: number, yaw: number): number {
  const turns = clockwise + yaw / (Math.PI * 2);
  return ((Math.round(turns * STEPS.turn) % STEPS.turn) / STEPS.turn) * Math.PI * 2;
}

function distance(one: Position, other: Position): number {
  return Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]);
}
