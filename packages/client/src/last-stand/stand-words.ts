import { Condition } from "@rookmarch/shared/last-stand/conditions";
import { RushKind } from "@rookmarch/shared/last-stand/pushes";

export const RUSH_NAMES: Readonly<Record<RushKind, string>> = {
  [RushKind.walkers]: "They get up",
  [RushKind.pack]: "The pack",
  [RushKind.ox]: "The ox",
  [RushKind.column]: "The column",
  [RushKind.radio]: "Voices on the radio",
  [RushKind.hunt]: "The hunt",
  [RushKind.ring]: "From all sides",
  [RushKind.stampede]: "The stampede",
  [RushKind.twoOxen]: "Two oxen",
  [RushKind.choir]: "The choir",
  [RushKind.herd]: "The herd",
  [RushKind.everybody]: "Everybody",
  [RushKind.pursuit]: "Move out",
};

export type ConditionWords = { name: string; effect: string };

/** Null where nothing is out of the ordinary. */
export const CONDITION_WORDS: Readonly<Record<Condition, ConditionWords | null>> = {
  [Condition.none]: null,
  [Condition.fog]: { name: "Fog", effect: "You will not see them from afar" },
  [Condition.blackout]: { name: "Blackout", effect: "No star shells go up" },
  [Condition.silence]: { name: "Radio silence", effect: "Nobody can tell from where they come" },
  [Condition.pack]: { name: "Running dead", effect: "Many more of them run" },
  [Condition.herd]: { name: "Ox country", effect: "An ox more with every rush" },
  [Condition.choir]: { name: "Howling night", effect: "A howler more, all the time" },
};
