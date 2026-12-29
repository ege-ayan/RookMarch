import type { Team } from "../team.ts";

/** A car is no tank, but is driven like one: it has wheels, no roof, and a machine gun in place of a turret. */
export const TankKind = { medium: 0, heavy: 1, flak: 2, car: 3 } as const;
export type TankKind = (typeof TankKind)[keyof typeof TankKind];
export const TANK_KINDS: readonly TankKind[] = Object.values(TankKind);

/** What a team can come back in. Cars stand about the map instead. */
export const SPAWNED_KINDS: readonly TankKind[] = TANK_KINDS.filter((kind) => kind !== TankKind.car);

/** Which of all tanks one is: every side builds its own of each kind. */
export type TankType = { kind: TankKind; make: Team };
