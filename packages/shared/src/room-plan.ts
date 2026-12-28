import type { Kit } from "./combat/kits.ts";
import type { MapId } from "./maps/game-map.ts";
import type { Hour } from "./maps/hour.ts";
import type { Mode } from "./rules.ts";

/** The end of the map that a team starts from. Which country that is depends on the map. */
export const Side = { west: 0, east: 1 } as const;
export type Side = (typeof Side)[keyof typeof Side];

export const SIDES: readonly Side[] = Object.values(Side);

/** How well a bot plays. */
export const Difficulty = { recruit: 0, regular: 1, veteran: 2, ace: 3 } as const;
export type Difficulty = (typeof Difficulty)[keyof typeof Difficulty];

export const DIFFICULTIES: readonly Difficulty[] = Object.values(Difficulty);

/** What the host of a room decides about its matches. */
export type RoomSettings = {
  mode: Mode;
  /** Null for the large maps in turns. */
  map: MapId | null;
  /** Null for days and nights in turns. */
  hour: Hour | null;
  /** The hour of the night that people start in when they hold out against the dead, from 1 to 10. */
  nightHour: number;
  /** Whether weapons and tanks hurt friends too. */
  hasFriendlyFire: boolean;
  /** Whether quick play may send anyone here during a match. */
  isOpen: boolean;
};

/** A bot that somebody has put on a side. Without a kit it takes what its team lacks. */
export type BotPlan = { side: Side; kit: Kit | null; difficulty: Difficulty };

/** Someone who has a place in a room: a person by their name, or a bot by how well it plays. */
export type RoomMember = { id: number } & (
  | { side: Side; kit: Kit; name: string; difficulty: null }
  | (BotPlan & { name: null })
);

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
