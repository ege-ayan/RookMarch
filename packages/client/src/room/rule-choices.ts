import type { MapId } from "@rookmarch/shared/maps/game-map";
import { HOURS, type Hour } from "@rookmarch/shared/maps/hour";
import { BATTLE_MAP_IDS, mapOf } from "@rookmarch/shared/maps/maps";
import { DIFFICULTIES, type Difficulty, MATCH_MINUTES, winningPointsIn } from "@rookmarch/shared/room-plan";
import { Mode, OFFERED_MODES } from "@rookmarch/shared/rules";

import { STRONGHOLDS } from "../hud/stronghold-looks.ts";
import { TEAM_NAMES } from "../hud/team-names.ts";
import { type Choice, type ChoiceGroup, ungrouped } from "../picker/choices.ts";
import { gamePicture, mapPicture } from "../pictures/pictures.ts";
import { DIFFICULTY_CLASSES, DIFFICULTY_NAMES, HOUR_NAMES, MODE_NAMES } from "./plan-names.ts";

const MODE_NOTES: Readonly<Record<Mode, string>> = {
  [Mode.battle]: "Two sides, and every kill counts",
  [Mode.zones]: "Hold three places for longer than they do",
  [Mode.football]: "Push a live bomb into their goal, five tanks a side",
  [Mode.lastStand]: "Ten of you, one position, and the fallen until dawn",
};

/** What is still being built can only be chosen where it is being built. */
const CHOSEN_MODES = import.meta.env.DEV ? [...OFFERED_MODES, Mode.lastStand] : OFFERED_MODES;

export const GAME_CHOICES: readonly ChoiceGroup<Mode>[] = ungrouped(
  CHOSEN_MODES.map((mode) => ({
    value: mode,
    name: MODE_NAMES[mode],
    note: MODE_NOTES[mode],
    // There is none yet of what is still being built.
    pictures: [gamePicture(mode)].filter((address) => address.length > 0),
  })),
);

/** How many maps the picture of all of them shows. */
const SHARED = 4;

const EVERY_MAP: Choice<null> = {
  value: null,
  name: "Large maps in turns",
  note: "Another one after every match",
  pictures: BATTLE_MAP_IDS.slice(0, SHARED).map(mapPicture),
};

/** Null leaves the map to the server. */
export const MAP_CHOICES: readonly ChoiceGroup<MapId | null>[] = ungrouped<MapId | null>([
  EVERY_MAP,
  ...BATTLE_MAP_IDS.map((id) => {
    const { name, sides, strongholds } = mapOf(id);
    const teams = sides.map(({ team }) => TEAM_NAMES[team]).join(" v ");
    const note = `${teams}. ${strongholds.map(({ kind }) => STRONGHOLDS[kind].name).join(", ")}`;
    return { value: id, name, note, pictures: [mapPicture(id)] };
  }),
]);

export const HOUR_CHOICES: readonly ChoiceGroup<Hour | null>[] = ungrouped<Hour | null>([
  { value: null, name: "Day and night in turns" },
  ...HOURS.map((hour) => ({ value: hour, name: HOUR_NAMES[hour] })),
]);

export const LENGTH_CHOICES = ungrouped(
  MATCH_MINUTES.map((minutes) => ({ value: minutes, name: `${minutes} minutes` })),
);

export function pointChoices(mode: Mode): readonly ChoiceGroup<number>[] {
  return ungrouped(winningPointsIn(mode).map((points) => ({ value: points, name: String(points) })));
}

export const DIFFICULTY_CHOICES: readonly ChoiceGroup<Difficulty>[] = ungrouped(
  DIFFICULTIES.map((one) => ({ value: one, name: DIFFICULTY_NAMES[one], tone: DIFFICULTY_CLASSES[one] })),
);
