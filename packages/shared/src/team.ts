/** The two sides of a match. */
export const Team = { allies: 0, axis: 1 } as const;
export type Team = (typeof Team)[keyof typeof Team];

export const TEAMS: readonly Team[] = Object.values(Team);
