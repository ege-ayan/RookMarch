import { type FirearmState, loaded } from "@rookmarch/shared/combat/firearm";
import { MACHINE_GUN } from "@rookmarch/shared/combat/mounted-arms";
import type { VehicleSite } from "@rookmarch/shared/maps/game-map";
import type { TankPose } from "@rookmarch/shared/protocol/poses";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Team } from "@rookmarch/shared/team";
import type { Ride } from "@rookmarch/shared/vehicles/actor";
import { Seat, type TankSeat } from "@rookmarch/shared/vehicles/seats";
import { parkedTank, type TankState } from "@rookmarch/shared/vehicles/tank";
import { TANK_TRAITS, type TankKind, type TankTraits } from "@rookmarch/shared/vehicles/tank-kinds";

/** For so long its wreck stays where it is. */
const WRECK_TICKS = TICKS_PER_SECOND * 20;
/** A tank that nobody has used for so long goes back to where it started, as good as new. */
const ABANDONED_TICKS = TICKS_PER_SECOND * 60;
/** From when a crew sets a charge until their tank blows up. */
export const FUSE_TICKS = TICKS_PER_SECOND * 5;
/** Nearer to where it first stood than this, a tank has not been taken out yet, in metres. */
const HOME_METRES = 8;

type TankRide = Extract<Ride, { tankId: number }>;
type Crew = Record<TankSeat, number | null>;

/** One of the tanks of a match, from one replacement to the next. */
export class Tank {
  readonly id: number;
  readonly site: VehicleSite<TankKind>;
  #state: TankState;
  #machineGun: FirearmState = loaded(MACHINE_GUN);
  #health: number;
  /** Whose crew has had it last. */
  #team: Team | null;
  /** Ticks until it blows up, and who has set the charge. Null for no charge. */
  #fuse: { ticks: number; setterId: number } | null = null;
  /** The players in its seats. */
  #crew: Crew = { [Seat.driver]: null, [Seat.gunner]: null };
  /** Since it was destroyed, or since anyone was last in it. */
  #idleTicks = 0;
  /** Whether it is one that comes later, and has not come yet. */
  #isAwaited: boolean;

  constructor(id: number, site: VehicleSite<TankKind>) {
    this.id = id;
    this.site = site;
    this.#state = parkedTank(site.place, site.yaw, site.kind);
    this.#health = this.traits.health;
    this.#team = site.team;
    this.#isAwaited = site.comesAfter !== undefined;
    if (this.#isAwaited) {
      this.#health = 0;
      this.#idleTicks = WRECK_TICKS;
    }
  }

  get traits(): TankTraits {
    return TANK_TRAITS[this.site.kind];
  }

  /** Whose it is. A tank that was taken out and left belongs to whoever comes first. */
  get team(): Team | null {
    return this.isCrewed || this.#metresFromHome() < HOME_METRES ? this.#team : null;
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
    const { id, team } = this;
    const { kind, make } = this.site;
    const isFused = this.#fuse !== null && this.isWhole;
    return { id, kind, make, team, ...aimed, speed, turn, health: this.#health, driverId, gunnerId, isFused };
  }

  /** Whether it is time for a new one in its place. */
  get isDue(): boolean {
    const { comesAfter } = this.site;
    if (this.#isAwaited) {
      return this.#idleTicks >= WRECK_TICKS + (comesAfter ?? 0) * TICKS_PER_SECOND;
    }
    if (!this.isWhole) {
      return comesAfter === undefined && this.#idleTicks >= this.traits.replacementTicks;
    }
    const isUsed = this.#health < this.traits.health || this.#metresFromHome() > 1;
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

  /** Puts a player into a seat. */
  seat(seat: TankSeat, { id, team }: { id: number; team: Team }): void {
    this.#crew = { ...this.#crew, [seat]: id };
    this.#team = team;
  }

  vacate(seat: TankSeat): void {
    this.#crew = { ...this.#crew, [seat]: null };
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
    if (this.isWhole) {
      return false;
    }
    this.#idleTicks = 0;
    return true;
  }

  /** Lets one tick pass. */
  age(): void {
    this.#idleTicks = this.isCrewed ? 0 : this.#idleTicks + 1;
    if (this.#fuse !== null) {
      this.#fuse = { ...this.#fuse, ticks: this.#fuse.ticks - 1 };
    }
  }

  /** Makes it a new tank where it first stood. */
  renew(): void {
    const { place, yaw, kind, team } = this.site;
    this.#state = parkedTank(place, yaw, kind);
    this.#machineGun = loaded(MACHINE_GUN);
    this.#health = this.traits.health;
    this.#team = team;
    this.#fuse = null;
    this.#idleTicks = 0;
    this.#isAwaited = false;
  }

  /** Its height does not count, as a blast may take the ground from under it. */
  #metresFromHome(): number {
    const [[x, , z], [homeX, , homeZ]] = [this.#state.place, this.site.place];
    return Math.hypot(x - homeX, z - homeZ);
  }
}
