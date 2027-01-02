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
  /** Two small teams in tanks that push an unexploded bomb into each other's goal. */
  football: "football",
} as const;
export type Mode = (typeof Mode)[keyof typeof Mode];
export const MODES: readonly Mode[] = Object.values(Mode);

export const MAX_PLAYERS = 24;

/** Half of them on each side. */
export const TEAM_SIZE = MAX_PLAYERS / 2;
/** More tanks than these would only get in each other's way around one bomb. */
export const FOOTBALL_TEAM_SIZE = 5;

/** How many play on a side, people and bots. */
export const SIDE_FOR: Readonly<Record<Mode, number>> = {
  [Mode.battle]: TEAM_SIZE,
  [Mode.zones]: TEAM_SIZE,
  [Mode.football]: FOOTBALL_TEAM_SIZE,
};

/** How many people fit into a room. */
export const ROOM_FOR: Readonly<Record<Mode, number>> = {
  [Mode.battle]: MAX_PLAYERS,
  [Mode.zones]: MAX_PLAYERS,
  [Mode.football]: FOOTBALL_TEAM_SIZE * 2,
};
