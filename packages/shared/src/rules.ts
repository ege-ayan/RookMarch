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
} as const;
export type Mode = (typeof Mode)[keyof typeof Mode];
export const MODES: readonly Mode[] = Object.values(Mode);

export const MAX_PLAYERS = 24;

/** Half of them on each side. */
export const TEAM_SIZE = MAX_PLAYERS / 2;
