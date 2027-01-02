import { Condition } from "@rookmarch/shared/last-stand/conditions";
import { Find } from "@rookmarch/shared/last-stand/finds";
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

/** What something is called, and what it does. */
export type Words = { name: string; effect: string };

/** Null where nothing is out of the ordinary. */
export const CONDITION_WORDS: Readonly<Record<Condition, Words | null>> = {
  [Condition.none]: null,
  [Condition.fog]: { name: "Fog", effect: "You will not see them from afar" },
  [Condition.blackout]: { name: "Blackout", effect: "No star shells go up" },
  [Condition.silence]: { name: "Radio silence", effect: "Nobody can tell from where they come" },
  [Condition.pack]: { name: "Running dead", effect: "Many more of them run" },
  [Condition.herd]: { name: "Ox country", effect: "An ox more with every rush" },
  [Condition.choir]: { name: "Howling night", effect: "A howler more, all the time" },
};

export const FIND_WORDS: Readonly<Record<Find, Words>> = {
  [Find.vest]: { name: "Steel vest", effect: "175 health instead of 100" },
  [Find.boots]: {
    name: "Good boots",
    effect: "Faster sprints, blows do not slow you, one more to throw",
  },
  [Find.coffee]: { name: "Hot coffee", effect: "You load and draw faster" },
  [Find.steelCores]: { name: "Steel cores", effect: "Your hits do a quarter more" },
  [Find.flask]: { name: "Hip flask", effect: "Every kill gives back some health" },
  [Find.bandolier]: { name: "Bandolier", effect: "All ammunition back after each push and march" },
  [Find.pliers]: { name: "Good pliers", effect: "Your wire lasts twice as long" },
  [Find.toolbox]: { name: "Toolbox", effect: "All parts back from what you take down" },
  [Find.crowbar]: { name: "Crowbar", effect: "One more part from every box" },
  [Find.bandages]: { name: "Bandages", effect: "You help others up twice as fast" },
};
