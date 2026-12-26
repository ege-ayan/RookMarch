import { Team } from "@rookmarch/shared/team";

export const TEAM_NAMES: Readonly<Record<Team, string>> = { [Team.allies]: "Allies", [Team.axis]: "Axis" };

export const TANK_NAMES: Readonly<Record<Team, string>> = { [Team.allies]: "Sherman", [Team.axis]: "Panzer IV" };

/** For the class of an element that takes the colour of a team. */
export const TEAM_CLASSES: Readonly<Record<Team, string>> = { [Team.allies]: "allies", [Team.axis]: "axis" };
