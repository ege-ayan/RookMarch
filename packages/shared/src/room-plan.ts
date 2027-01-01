import type { Trade } from "./combat/loadouts.ts";
import type { MapId } from "./maps/game-map.ts";
import type { Hour } from "./maps/hour.ts";
import { Mode } from "./rules.ts";

/** The end of the map that a team starts from. Which country that is depends on the map. */
export const Side = { west: 0, east: 1 } as const;
export type Side = (typeof Side)[keyof typeof Side];

export const SIDES: readonly Side[] = Object.values(Side);

/** How well a bot plays. */
export const Difficulty = { recruit: 0, regular: 1, veteran: 2, ace: 3 } as const;
export type Difficulty = (typeof Difficulty)[keyof typeof Difficulty];

export const DIFFICULTIES: readonly Difficulty[] = Object.values(Difficulty);

/** What the host of a room can choose from for the length of a match, and for the points that win it. */
export const MATCH_MINUTES = [5, 10, 15, 20, 30, 45] as const;
export const WINNING_POINTS = [50, 100, 150, 250, 400, 600] as const;
/** The same for football, where every goal is a point. None of them is among the others. */
export const WINNING_GOALS = [1, 3, 5, 7, 10] as const;
/** What a match is like where nobody has decided about that. */
export const USUAL_LENGTH = { matchMinutes: 15, pointsToWin: 150 } as const;
export const USUAL_FOOTBALL_LENGTH = { matchMinutes: 10, pointsToWin: 5 } as const;

/** How many points can win a match of this kind. */
export function winningPointsIn(mode: Mode): readonly number[] {
  return mode === Mode.football ? WINNING_GOALS : WINNING_POINTS;
}

export function usualLengthOf(mode: Mode): Pick<RoomSettings, "matchMinutes" | "pointsToWin"> {
  return mode === Mode.football ? USUAL_FOOTBALL_LENGTH : USUAL_LENGTH;
}

/** What the host of a room decides about its matches. */
export type RoomSettings = {
  mode: Mode;
  /** Null for the large maps in turns. */
  map: MapId | null;
  /** Null for days and nights in turns. */
  hour: Hour | null;
  /** The hour of the night that people start in when they hold out against the dead, from 1 to 10. */
  nightAct: number;
  /** How long a match takes at most. */
  matchMinutes: number;
  /** The first team with this many points wins. */
  pointsToWin: number;
  /** Whether weapons and tanks hurt friends too. */
  hasFriendlyFire: boolean;
  /** Whether quick play may send anyone here during a match. */
  isOpen: boolean;
};

/** A bot that somebody has put on a side. Without a trade it takes one that its team lacks. */
export type BotPlan = { side: Side; trade: Trade | null; difficulty: Difficulty };

/** Someone who has a place in a room: a person by their name, or a bot by how well it plays. `votes` want them gone. */
export type RoomMember = { id: number } & (
  | { side: Side; trade: Trade; name: string; difficulty: null; votes: number }
  | (BotPlan & { name: null })
);

/** One person alone never decides about another. */
const FEWEST_VOTES = 2;

/** How many votes send somebody away from among so many people: more than half of the others. */
export function votesNeeded(people: number): number {
  return Math.max(FEWEST_VOTES, Math.floor((people - 1) / 2) + 1);
}

/** Who plays on which side of a room, and by which rules. */
export type RoomPlan = {
  /** The one who decides, null in a room of quick play. */
  hostId: number | null;
  /** False while the host prepares a match. */
  isPlaying: boolean;
  settings: RoomSettings;
  /** Where the first match takes place, which tells the countries of both sides. */
  firstMap: MapId;
  firstHour: Hour;
  members: readonly RoomMember[];
};
