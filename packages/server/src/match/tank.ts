import { type FirearmState, loaded } from "@rookmarch/shared/combat/firearm";
import { MACHINE_GUN } from "@rookmarch/shared/combat/mounted-arms";
import type { TankPose } from "@rookmarch/shared/protocol/poses";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Ride } from "@rookmarch/shared/vehicles/actor";
import { Seat, type TankSeat } from "@rookmarch/shared/vehicles/seats";
import { FULL_TANK_HEALTH, parkedTank, type TankState } from "@rookmarch/shared/vehicles/tank";

import type { Spawn } from "./spawns.ts";

/** From a tank's destruction until there is a new one. */
export const REPLACEMENT_TICKS = TICKS_PER_SECOND * 90;
/** For so long its wreck stays where it is. */
const WRECK_TICKS = TICKS_PER_SECOND * 20;
/** A tank that nobody has used for so long goes back to where it started, as good as new. */
const ABANDONED_TICKS = TICKS_PER_SECOND * 60;

type TankRide = Extract<Ride, { tankId: number }>;
type Crew = Record<TankSeat, number | null>;

/** One of the tanks of a match, from one replacement to the next. */
export class Tank {
  readonly id: number;
  readonly home: Spawn;
  #state: TankState;
  #machineGun: FirearmState = loaded(MACHINE_GUN);
  #health = FULL_TANK_HEALTH;
  /** The players in its seats. */
  #crew: Crew = { [Seat.driver]: null, [Seat.gunner]: null };
  /** Since it was destroyed, or since anyone was last in it. */
  #idleTicks = 0;

  constructor(id: number, home: Spawn) {
    this.id = id;
    this.home = home;
    this.#state = parkedTank(home.feet, home.yaw);
  }

  get state(): TankState {
    return this.#state;
  }

  get isWhole(): boolean {
    return this.#health > 0;
  }

  /** Whether it takes up room: it does as a wreck, but not once that is cleared away. */
  get isThere(): boolean {
    return this.isWhole || this.#idleTicks < WRECK_TICKS;
  }

  get crew(): Readonly<Crew> {
    return this.#crew;
  }

  get pose(): TankPose {
    const { place, yaw, pitch, roll, turretYaw, gunPitch, speed, turn } = this.#state;
    const { [Seat.driver]: driverId, [Seat.gunner]: gunnerId } = this.#crew;
    const aimed = { place, yaw, pitch, roll, turretYaw, gunPitch };
    return { id: this.id, ...aimed, speed, turn, health: this.#health, driverId, gunnerId };
  }

  /** Whether it is time for a new one in its place. */
  get isDue(): boolean {
    if (!this.isWhole) {
      return this.#idleTicks >= REPLACEMENT_TICKS;
    }
    // Its height does not count, as a blast may take the ground from under it.
    const [[x, , z], [homeX, , homeZ]] = [this.#state.place, this.home.feet];
    const isUsed = this.#health < FULL_TANK_HEALTH || Math.hypot(x - homeX, z - homeZ) > 1;
    return isUsed && this.#idleTicks >= ABANDONED_TICKS;
  }

  /** The part of the tank that is worked from a seat. */
  rideFrom(seat: TankSeat): TankRide {
    switch (seat) {
      case Seat.driver:
        return { seat, tankId: this.id, tank: this.#state };
      case Seat.gunner:
        return { seat, tankId: this.id, machineGun: this.#machineGun };
    }
  }

  /** Takes over what someone in a seat has done with it. */
  become(ride: TankRide): void {
    switch (ride.seat) {
      case Seat.driver:
        this.#state = ride.tank;
        break;
      case Seat.gunner:
        this.#machineGun = ride.machineGun;
        break;
    }
  }

  roll(state: TankState): void {
    this.#state = state;
  }

  /** Puts a player into a seat, or nobody. */
  seat(seat: TankSeat, playerId: number | null): void {
    this.#crew = { ...this.#crew, [seat]: playerId };
  }

  /** True when it is destroyed by that. */
  suffer(damage: number): boolean {
    this.#health = Math.max(0, this.#health - Math.round(damage));
    if (this.isWhole) {
      return false;
    }
    this.#idleTicks = 0;
    return true;
  }

  /** Lets one tick pass. */
  age(): void {
    const isCrewed = Object.values(this.#crew).some((id) => id !== null);
    this.#idleTicks = isCrewed ? 0 : this.#idleTicks + 1;
  }

  /** Makes it a new tank where it first stood. */
  renew(): void {
    this.#state = parkedTank(this.home.feet, this.home.yaw);
    this.#machineGun = loaded(MACHINE_GUN);
    this.#health = FULL_TANK_HEALTH;
    this.#idleTicks = 0;
  }
}
