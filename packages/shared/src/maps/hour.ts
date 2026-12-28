/** The time of day at which two teams fight. The dead come at night whatever this says. */
export const Hour = { day: 0, night: 1 } as const;
export type Hour = (typeof Hour)[keyof typeof Hour];

export const HOURS: readonly Hour[] = Object.values(Hour);
