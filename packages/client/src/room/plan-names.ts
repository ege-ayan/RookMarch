import type { MapId } from "@rookmarch/shared/maps/game-map";
import { Hour } from "@rookmarch/shared/maps/hour";
import { mapOf } from "@rookmarch/shared/maps/maps";
import { Difficulty, type RoomSettings } from "@rookmarch/shared/room-plan";
import { isAgainstTheDead, Mode } from "@rookmarch/shared/rules";

export const DIFFICULTY_NAMES: Readonly<Record<Difficulty, string>> = {
  [Difficulty.recruit]: "Recruit",
  [Difficulty.regular]: "Regular",
  [Difficulty.veteran]: "Veteran",
  [Difficulty.ace]: "Ace",
};

/** For the class of an element that takes the colour of a difficulty. */
export const DIFFICULTY_CLASSES: Readonly<Record<Difficulty, string>> = {
  [Difficulty.recruit]: "recruit",
  [Difficulty.regular]: "regular",
  [Difficulty.veteran]: "veteran",
  [Difficulty.ace]: "ace",
};

export const MODE_NAMES: Readonly<Record<Mode, string>> = {
  [Mode.battle]: "Team deathmatch",
  [Mode.zones]: "Zone capture",
  [Mode.football]: "Tank football",
  [Mode.lastStand]: "Last Stand",
};

export const HOUR_NAMES: Readonly<Record<Hour, string>> = { [Hour.day]: "Day", [Hour.night]: "Night" };

/** Battles move on to another map unless the host has picked one. The dead and the football stay where they are. */
export function placeOf({ mode, map }: RoomSettings, first: { map: MapId; hour: Hour }): string {
  const { name } = mapOf(first.map);
  if (isAgainstTheDead(mode)) {
    return name;
  }
  const place = first.hour === Hour.night ? `${name} by night` : name;
  return map === null && mode !== Mode.football ? `${place}, then the others` : place;
}
