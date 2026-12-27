/** Every faction. Two of them fight in a match, as its map says. */
export const Team = { allies: 0, axis: 1, comintern: 2 } as const;
export type Team = (typeof Team)[keyof typeof Team];

export const TEAMS: readonly Team[] = Object.values(Team);
