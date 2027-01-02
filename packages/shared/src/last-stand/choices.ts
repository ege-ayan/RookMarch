import type { MapId } from "../maps/game-map.ts";
import { CONDITION_TRAITS, CONDITIONS, Condition } from "./conditions.ts";
import { metresBetween, positionOn, waysFrom } from "./positions.ts";
import { isLastOfNight } from "./pushes.ts";

/** Something that people can decide on once a position has held. */
export type StandChoice = {
  /** The number of the position to go to, or null to wait for the sun where they are. */
  goal: number | null;
  condition: Condition;
  /** How many more boxes of parts than usual lie on the way and there. */
  boxes: number;
};

/** So many roads are open each time. */
const ROADS = 2;
/** A road that is longer than this brings a box more for each time that it is that much longer, in metres. */
const LONG_ROAD = { from: 90, perBox: 35 } as const;

/** To see the sun rise, which wins the night. */
export const WAIT_FOR_DAWN: StandChoice = { goal: null, condition: Condition.none, boxes: 0 };

/** What is open to people after a push. `past` are the positions that they have been at, in order. */
export function drawChoices(
  { map, push, past }: { map: MapId; push: number; past: readonly number[] },
  random: () => number,
): StandChoice[] {
  const here = past.at(-1) ?? 0;
  const from = positionOn(map, here);
  const ways = shuffled(waysFrom(map, here), random);
  // Where nobody has been for the longest comes first.
  const goals = ways.toSorted((one, other) => past.lastIndexOf(one) - past.lastIndexOf(other)).slice(0, ROADS);
  const conditions = shuffled(CONDITIONS, random);
  const roads = goals.map((goal, index) => {
    const condition = conditions[index] ?? Condition.none;
    const more = (metresBetween(from.at, positionOn(map, goal).at) - LONG_ROAD.from) / LONG_ROAD.perBox;
    return { goal, condition, boxes: CONDITION_TRAITS[condition].boxes + Math.max(0, Math.round(more)) };
  });
  return isLastOfNight(push) ? [...roads, WAIT_FOR_DAWN] : roads;
}

/**
 * The number of what most people want. More than half have to want to wait for the sun, or all others would be
 * held back. Chance decides between what as many want, and for people who say nothing.
 */
export function decided(choices: readonly StandChoice[], votes: readonly number[], random: () => number): number {
  const countOf = (index: number): number => votes.filter((vote) => vote === index).length;
  const end = choices.findIndex(({ goal }) => goal === null);
  if (end >= 0 && countOf(end) > votes.length / 2) {
    return end;
  }
  const roads = choices.map((_, index) => index).filter((index) => index !== end);
  const most = Math.max(...roads.map(countOf));
  const [first = 0] = shuffled(
    roads.filter((index) => countOf(index) === most),
    random,
  );
  return first;
}

function shuffled<Item>(items: readonly Item[], random: () => number): Item[] {
  return items
    .map((item) => ({ item, luck: random() }))
    .toSorted((one, other) => one.luck - other.luck)
    .map(({ item }) => item);
}
