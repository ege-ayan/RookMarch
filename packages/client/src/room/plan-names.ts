import type { MapId } from "@rookmarch/shared/maps/game-map";
import { mapOf } from "@rookmarch/shared/maps/maps";
import { Difficulty, type RoomSettings } from "@rookmarch/shared/room-plan";
import { Mode } from "@rookmarch/shared/rules";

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
  [Mode.night]: "Night Shift",
  [Mode.zones]: "Zone capture",
};

/** Battles move on to another map unless the host has picked one. Nights stay where they are. */
export function placeOf({ mode, map }: RoomSettings, firstMap: MapId): string {
  const { name } = mapOf(firstMap);
  return map === null && mode !== Mode.night ? `${name}, then the others` : name;
}
