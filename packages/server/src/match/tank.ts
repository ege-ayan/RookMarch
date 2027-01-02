import { ARSENAL } from "@rookmarch/shared/combat/arsenal";
import { type FirearmState, loaded } from "@rookmarch/shared/combat/firearm";
import type { VehicleSite } from "@rookmarch/shared/maps/game-map";
import type { TankPose } from "@rookmarch/shared/protocol/poses";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Team } from "@rookmarch/shared/team";
import type { Ride } from "@rookmarch/shared/vehicles/actor";
import { Seat, type TankSeat } from "@rookmarch/shared/vehicles/seats";
import { parkedTank, type TankState } from "@rookmarch/shared/vehicles/tank";
import { NO_FAULTS, type TankFault, withFaults } from "@rookmarch/shared/vehicles/tank-faults";
import type { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import { type TankTraits, tankTraits } from "@rookmarch/shared/vehicles/tank-traits";
import { tankModel } from "@rookmarch/shared/vehicles/vehicle-model";

import type { Kept } from "./depot.ts";

/** For so long its wreck stays where it is. */
const WRECK_TICKS = TICKS_PER_SECOND * 20;
/** A tank that nobody has used for so long is fetched back, and is as good as new. */
const ABANDONED_TICKS = TICKS_PER_SECOND * 60;
/** From when a crew sets a charge until their tank blows up. */
export const FUSE_TICKS = TICKS_PER_SECOND * 5;

const Phase = { kept: 0, inField: 1, wreck: 2 } as const;
type Phase = (typeof Phase)[keyof typeof Phase];

type TankRide = Extract<Ride, { tankId: number }>;
type Crew = Record<TankSeat, number | null>;

/** One of the tanks of a match. It comes with a driver, and is replaced a while after it was destroyed. */
export class Tank {
  readonly id: number;
  readonly site: VehicleSite<TankKind>;
  #phase: Phase = Phase.kept;
  #state: TankState;
  #machineGun: FirearmState;
  #health: number;
  /** Whose crew has had it last. */
  #team: Team;
  /** Ticks until it blows up, and who has set the charge. Null for no charge. */
  #fuse: { ticks: number; setterId: number } | null = null;
  /** The players in its seats. */
  #crew: Crew = { [Seat.driver]: null, [Seat.gunner]: null };
  /** Since it was destroyed, or since anyone was last in it. */
  #idleTicks = 0;
  /** Until its team has it again. */
  #waitTicks = 0;

  constructor(id: number, site: VehicleSite<TankKind>) {
    this.id = id;
    this.site = site;
    this.#state = parkedTank(site.place, site.yaw, site);
    this.#health = this.traits.health;
    this.#machineGun = loaded(ARSENAL[this.traits.machineGun]);
    this.#team = site.make;
  }

  get traits(): TankTraits {
    return tankTraits(this.site);
  }

  /** Whose it is. One that was left belongs to whoever comes first. */
  get team(): Team | null {
    return this.isCrewed ? this.#team : null;
  }

  get isCrewed(): boolean {
    return Object.values(this.#crew).some((id) => id !== null);
  }

  /** Who has set the charge that goes off in this very tick, or null. */
  get blownUpBy(): number | null {
    return this.#fuse?.ticks === 0 ? this.#fuse.setterId : null;
  }

  get state(): TankState {
    return this.#state;
  }

  get isWhole(): boolean {
    return this.#phase === Phase.inField;
  }

  /** Whether it takes up room: it does as a wreck, but not once that is cleared away. */
  get isThere(): boolean {
    return this.#phase !== Phase.kept;
  }

  get isReady(): boolean {
    return this.#phase === Phase.kept && this.#waitTicks === 0;
  }

  /** What its team is told of it. */
  get kept(): Kept {
    const waitTicks = this.isWhole ? null : this.#waitTicks;
    return { model: tankModel(this.site), isReady: this.isReady, waitTicks };
  }

  get crew(): Readonly<Crew> {
    return this.#crew;
  }

  get pose(): TankPose {
    const { place, yaw, pitch, roll, turretYaw, gunPitch, speed, turn } = this.#state;
    const { [Seat.driver]: driverId, [Seat.gunner]: gunnerId } = this.#crew;
    const aimed = { place, yaw, pitch, roll, turretYaw, gunPitch };
    const { id, team } = this;
    const { kind, make } = this.site;
    const isFused = this.#fuse !== null && this.isWhole;
    return { id, kind, make, team, ...aimed, speed, turn, health: this.#health, driverId, gunnerId, isFused };
  }

  /** The part of the tank that is worked from a seat. */
  rideFrom(seat: TankSeat): TankRide {
    switch (seat) {
      case Seat.driver:
        return { seat, tankId: this.id, tank: this.#state };
      case Seat.gunner:
        return { seat, tankId: this.id, weapon: this.traits.machineGun, machineGun: this.#machineGun };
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

  /** Puts a player into a seat. */
  seat(seat: TankSeat, { id, team }: { id: number; team: Team }): void {
    this.#crew = { ...this.#crew, [seat]: id };
    this.#team = team;
  }

  vacate(seat: TankSeat): void {
    this.#crew = { ...this.#crew, [seat]: null };
  }

  /** Takes it off the field at once, whatever has become of it, and has it ready again. */
  fetchBack(): void {
    this.#phase = Phase.kept;
    this.#waitTicks = 0;
  }

  /** Lets a charge burn in the empty tank. */
  rig(setterId: number): void {
    if (this.isWhole && !this.isCrewed && this.#fuse === null) {
      this.#fuse = { ticks: FUSE_TICKS, setterId };
    }
  }

  /** True when it is destroyed by that. */
  suffer(damage: number): boolean {
    this.#health = Math.max(0, this.#health - Math.round(damage));
    if (this.#health > 0) {
      return false;
    }
    this.#phase = Phase.wreck;
    this.#idleTicks = 0;
    this.#waitTicks = this.traits.replacementTicks;
    return true;
  }

  /** Gives back this share of its health, and lets everything in it work again. */
  mend(share: number): void {
    const { health } = this.traits;
    this.#health = Math.min(health, this.#health + Math.round(health * share));
    this.#state = { ...this.#state, faults: NO_FAULTS };
  }

  /** These parts no longer work until the crew has mended them. */
  fail(broken: readonly TankFault[]): void {
    if (broken.length > 0) {
      this.#state = { ...this.#state, faults: withFaults(this.#state.faults, broken) };
    }
  }

  /** Lets one tick pass. */
  age(): void {
    this.#idleTicks = this.isCrewed ? 0 : this.#idleTicks + 1;
    this.#waitTicks = Math.max(0, this.#waitTicks - 1);
    if (this.isThere && this.#idleTicks >= (this.isWhole ? ABANDONED_TICKS : WRECK_TICKS)) {
      this.#phase = Phase.kept;
    }
    if (this.#fuse !== null) {
      this.#fuse = { ...this.#fuse, ticks: this.#fuse.ticks - 1 };
    }
  }

  /** Brings it into the field at one of the places of its team, as good as new. */
  deploy({ place, yaw }: Pick<VehicleSite<TankKind>, "place" | "yaw">): void {
    this.#phase = Phase.inField;
    this.#state = parkedTank(place, yaw, this.site);
    this.#machineGun = loaded(ARSENAL[this.traits.machineGun]);
    this.#health = this.traits.health;
    this.#fuse = null;
    this.#idleTicks = 0;
  }
}
