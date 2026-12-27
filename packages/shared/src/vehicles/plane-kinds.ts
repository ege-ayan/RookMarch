import type { Team } from "../team.ts";

export const PlaneKind = { fighter: 0, interceptor: 1, diveBomber: 2 } as const;
export type PlaneKind = (typeof PlaneKind)[keyof typeof PlaneKind];
export const PLANE_KINDS: readonly PlaneKind[] = Object.values(PlaneKind);

/** Which of all aircraft one is: every side builds its own of each kind. */
export type PlaneType = { kind: PlaneKind; make: Team };
