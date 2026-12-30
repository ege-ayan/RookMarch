/** The time of day at which two teams fight. The dead come at night whatever this says. */
export const Hour = { day: 0, night: 1 } as const;
export type Hour = (typeof Hour)[keyof typeof Hour];

export const HOURS: readonly Hour[] = Object.values(Hour);

/** From how far people are noticed next to a clear day: those without a light, and those who carry one. */
export type Clarity = { dark: number; lit: number };

export const CLARITY: Readonly<Record<Hour, Clarity>> = {
  [Hour.day]: { dark: 1, lit: 1 },
  // A lamp is seen from further away than whoever holds it could be by day.
  [Hour.night]: { dark: 0.4, lit: 1.3 },
};
