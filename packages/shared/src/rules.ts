import { NIGHT_PLAYERS } from "./night/waves.ts";

export const TICKS_PER_SECOND = 60;

/** The server tells players about each other every so many ticks. */
export const TICKS_PER_SNAPSHOT = 2;

/** How long somebody stays dead: a little longer than they watch who has killed them. */
export const RESPAWN_TICKS = TICKS_PER_SECOND * 8;

/** What is played in a room. */
export const Mode = {
  /** Two teams that earn their points by holding zones. What everybody plays who has not chosen anything else. */
  zones: "zones",
  /** Two teams that earn their points by killing each other. */
  battle: "battle",
  /** Up to four people against the dead. */
  night: "night",
  /** Up to ten people hold a position against a horde. */
  lastStand: "lastStand",
} as const;
export type Mode = (typeof Mode)[keyof typeof Mode];
export const MODES: readonly Mode[] = Object.values(Mode);
/** What players can choose. Nothing against the dead is open yet. */
export const OFFERED_MODES: readonly Mode[] = MODES.filter((mode) => !isAgainstTheDead(mode));

/** Whether everybody is on the same side. */
export function isAgainstTheDead(mode: Mode): boolean {
  return mode === Mode.night || mode === Mode.lastStand;
}

/** So many people hold out together at most in a last stand. */
export const STAND_PLAYERS = 10;

export const MAX_PLAYERS = 24;

/** Half of them on each side. */
export const TEAM_SIZE = MAX_PLAYERS / 2;

/** How many people fit into a room. */
export const ROOM_FOR: Readonly<Record<Mode, number>> = {
  [Mode.battle]: MAX_PLAYERS,
  [Mode.night]: NIGHT_PLAYERS,
  [Mode.lastStand]: STAND_PLAYERS,
  [Mode.zones]: MAX_PLAYERS,
};
