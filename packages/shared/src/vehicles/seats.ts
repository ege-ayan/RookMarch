/** Everything that a player can sit in or stand at, whatever the vehicle. */
export const Seat = { driver: 0, gunner: 1, pilot: 2, flak: 3 } as const;
export type Seat = (typeof Seat)[keyof typeof Seat];

export type TankSeat = typeof Seat.driver | typeof Seat.gunner;

/** A place in a certain vehicle. */
export type TankBerth = { seat: TankSeat; tankId: number };
export type PlaneBerth = { seat: typeof Seat.pilot; planeId: number };
export type FlakBerth = { seat: typeof Seat.flak; flakId: number };
export type Berth = TankBerth | PlaneBerth | FlakBerth;

/** What can be destroyed, for the news of it. */
export const VehicleKind = { tank: 0, plane: 1 } as const;
export type VehicleKind = (typeof VehicleKind)[keyof typeof VehicleKind];
