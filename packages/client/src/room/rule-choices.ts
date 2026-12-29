import type { MapId } from "@rookmarch/shared/maps/game-map";
import { HOURS, type Hour } from "@rookmarch/shared/maps/hour";
import { BATTLE_MAP_IDS, mapOf, NIGHT_MAP_IDS } from "@rookmarch/shared/maps/maps";
import { firstWaveOf, NIGHT_HOURS } from "@rookmarch/shared/night/waves";
import { DIFFICULTIES, type Difficulty, MATCH_MINUTES, WINNING_POINTS } from "@rookmarch/shared/room-plan";
import { MODES, Mode } from "@rookmarch/shared/rules";

import { hourName } from "../hud/hour-names.ts";
import { STRONGHOLDS } from "../hud/stronghold-looks.ts";
import { TEAM_NAMES } from "../hud/team-names.ts";
import { type Choice, type ChoiceGroup, ungrouped } from "../picker/choices.ts";
import { gamePicture, mapPicture } from "../pictures/pictures.ts";
import { DIFFICULTY_CLASSES, DIFFICULTY_NAMES, HOUR_NAMES, MODE_NAMES } from "./plan-names.ts";

const MODE_NOTES: Readonly<Record<Mode, string>> = {
  [Mode.battle]: "Two sides, and every kill counts",
  [Mode.zones]: "Hold three places for longer than they do",
  [Mode.night]: "All of you against a hundred waves of the dead",
};

export const GAME_CHOICES: readonly ChoiceGroup<Mode>[] = ungrouped(
  MODES.map((mode) => ({
    value: mode,
    name: MODE_NAMES[mode],
    note: MODE_NOTES[mode],
    pictures: [gamePicture(mode)],
  })),
);

/** How many maps the picture of all of them shows. */
const SHARED = 4;

const BATTLE_MAP_CHOICES = mapChoices("Large maps in turns", "Another one after every match", BATTLE_MAP_IDS, (id) => {
  const { sides, strongholds } = mapOf(id);
  const teams = sides.map(({ team }) => TEAM_NAMES[team]).join(" v ");
  return `${teams}. ${strongholds.map(({ kind }) => STRONGHOLDS[kind].name).join(", ")}`;
});
const NIGHT_MAP_CHOICES = mapChoices(
  "Any place with walls",
  "Wherever the dead get up",
  NIGHT_MAP_IDS,
  (id) => `${mapOf(id).night?.doors.length ?? 0} doors, ${mapOf(id).night?.engines.length ?? 0} machines`,
);

/** Null leaves the map to the server. */
export function mapChoicesOf(mode: Mode): readonly ChoiceGroup<MapId | null>[] {
  return mode === Mode.night ? NIGHT_MAP_CHOICES : BATTLE_MAP_CHOICES;
}

function mapChoices(
  any: string,
  anyNote: string,
  ids: readonly MapId[],
  noteOf: (id: MapId) => string,
): readonly ChoiceGroup<MapId | null>[] {
  const all: Choice<null> = { value: null, name: any, note: anyNote, pictures: ids.slice(0, SHARED).map(mapPicture) };
  const each = ids.map((id) => ({ value: id, name: mapOf(id).name, note: noteOf(id), pictures: [mapPicture(id)] }));
  return ungrouped<MapId | null>([all, ...each]);
}

export const HOUR_CHOICES: readonly ChoiceGroup<Hour | null>[] = ungrouped<Hour | null>([
  { value: null, name: "Day and night in turns" },
  ...HOURS.map((hour) => ({ value: hour, name: HOUR_NAMES[hour] })),
]);

export const NIGHT_HOUR_CHOICES = ungrouped(
  NIGHT_HOURS.map((hour) => ({ value: hour, name: `Wave ${firstWaveOf(hour)}`, note: hourName(hour) })),
);

export const LENGTH_CHOICES = ungrouped(
  MATCH_MINUTES.map((minutes) => ({ value: minutes, name: `${minutes} minutes` })),
);

export const POINT_CHOICES = ungrouped(WINNING_POINTS.map((points) => ({ value: points, name: String(points) })));

export const DIFFICULTY_CHOICES: readonly ChoiceGroup<Difficulty>[] = ungrouped(
  DIFFICULTIES.map((one) => ({ value: one, name: DIFFICULTY_NAMES[one], tone: DIFFICULTY_CLASSES[one] })),
);
