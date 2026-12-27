/** Everything that a player can sit in or stand at, whatever the vehicle. */
export const Seat = { driver: 0, gunner: 1, pilot: 2, gun: 3 } as const;
export type Seat = (typeof Seat)[keyof typeof Seat];

export type TankSeat = typeof Seat.driver | typeof Seat.gunner;

/** A place in a certain vehicle. */
export type TankBerth = { seat: TankSeat; tankId: number };
export type PlaneBerth = { seat: typeof Seat.pilot; planeId: number };
/** At a gun that stands where it is. */
export type GunBerth = { seat: typeof Seat.gun; gunId: number };
export type Berth = TankBerth | PlaneBerth | GunBerth;

export function isSameBerth(one: Berth | null, other: Berth | null): boolean {
  return one?.seat === other?.seat && vehicleOf(one) === vehicleOf(other);
}

function vehicleOf(berth: Berth | null): number | null {
  switch (berth?.seat) {
    case undefined:
      return null;
    case Seat.driver:
    case Seat.gunner:
      return berth.tankId;
    case Seat.pilot:
      return berth.planeId;
    case Seat.gun:
      return berth.gunId;
  }
}

/** What can be destroyed, for the news of it. */
export const VehicleKind = { tank: 0, plane: 1 } as const;
export type VehicleKind = (typeof VehicleKind)[keyof typeof VehicleKind];
