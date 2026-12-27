import type { Team } from "../team.ts";

export const TankKind = { medium: 0, heavy: 1, flak: 2 } as const;
export type TankKind = (typeof TankKind)[keyof typeof TankKind];
export const TANK_KINDS: readonly TankKind[] = Object.values(TankKind);

/** Which of all tanks one is: every side builds its own of each kind. */
export type TankType = { kind: TankKind; make: Team };
