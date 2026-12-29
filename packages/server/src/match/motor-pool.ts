import { isOverGround } from "@rookmarch/shared/maps/landscape";
import type { Stage } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { Hull } from "@rookmarch/shared/movement/hulls";
import { standingAt } from "@rookmarch/shared/movement/player";
import { hullsAsSent, type VehiclePoses } from "@rookmarch/shared/protocol/poses";
import type { Team } from "@rookmarch/shared/team";
import type { Ride } from "@rookmarch/shared/vehicles/actor";
import type { Stock } from "@rookmarch/shared/vehicles/arrival";
import { PatientType, patientInReach, seatInReach } from "@rookmarch/shared/vehicles/boarding";
import { gunCrewFeet, gunLook } from "@rookmarch/shared/vehicles/fixed-gun";
import { type Berth, Seat } from "@rookmarch/shared/vehicles/seats";
import { driverFeet, gunnerFeet } from "@rookmarch/shared/vehicles/turret";

import { Battery } from "./battery.ts";
import { stocksOf } from "./depot.ts";
import type { Fighter } from "./fighter.ts";
import { Garage } from "./garage.ts";
import { bailedOut, Hangar } from "./hangar.ts";

/** The share of its health that one turn with a repair kit gives back to something. */
const MENDED_SHARE = 0.1;

/** All vehicles of a match, and who gets into and out of them. */
export class MotorPool {
  readonly garage: Garage;
  readonly hangar: Hangar;
  readonly #battery: Battery;

  constructor(stage: Stage) {
    this.garage = new Garage(stage);
    this.hangar = new Hangar(stage);
    this.#battery = new Battery(stage);
  }

  get poses(): VehiclePoses {
    return { tanks: this.garage.poses, planes: this.hangar.poses, guns: this.#battery.poses };
  }

  /** What a team can come back in, now or later. */
  stocksOf(team: Team, tick: number): Stock[] {
    return stocksOf([...this.garage.keptBy(team), ...this.hangar.keptBy(team)], tick);
  }

  /** Lets what stands still sink to the ground, wherever that is after a blast. */
  settle(): void {
    this.#battery.settle();
  }

  /** Lets somebody do a turn of work on the nearest thing that needs it. False when there is none. */
  mend({ team, soldier }: Fighter): boolean {
    const patient = patientInReach(team, soldier.body.feet, this.poses);
    switch (patient?.type) {
      case PatientType.tank:
        this.garage.tankOf({ tankId: patient.id }).mend(MENDED_SHARE);
        return true;
      case PatientType.gun:
        this.#battery.mend(patient.id, MENDED_SHARE);
        return true;
      case undefined:
        return false;
    }
  }

  /** Does harm to a fixed gun. Returns the id of whoever has to leave it, as it is broken now. */
  scrap(gunId: number, damage: number): { isBroken: boolean; gunnerId: number | null } {
    const isBroken = this.#battery.suffer(gunId, damage);
    return { isBroken, gunnerId: isBroken ? this.#battery.gunOf(gunId).gunnerId : null };
  }

  /** Whether whoever sits there can be hit like somebody on foot. */
  isInTheOpen(berth: Berth): boolean {
    switch (berth.seat) {
      case Seat.driver:
      case Seat.gunner:
        return this.garage.tankOf(berth).traits.isSoft;
      case Seat.pilot:
        return false;
      case Seat.gun:
        return true;
    }
  }

  /** The room that everything on the ground takes up, just as players are told it. */
  get hulls(): Hull[] {
    return hullsAsSent(this.garage.poses);
  }

  /** What a player works from their seat, null on foot. */
  rideOf({ berth }: Fighter): Ride | null {
    if (berth === null) {
      return null;
    }
    switch (berth.seat) {
      case Seat.driver:
      case Seat.gunner:
        return this.garage.tankOf(berth).rideFrom(berth.seat);
      case Seat.pilot:
        return { ...berth, plane: this.hangar.planeOf(berth.planeId).state };
      case Seat.gun: {
        const { kind, place, yaw, gun } = this.#battery.gunOf(berth.gunId);
        return { ...berth, kind, place, yaw, gun };
      }
    }
  }

  /** Takes over what someone in a seat has done with their vehicle. */
  become(ride: Ride): void {
    switch (ride.seat) {
      case Seat.driver:
      case Seat.gunner:
        this.garage.tankOf(ride).become(ride);
        break;
      case Seat.pilot:
        this.hangar.planeOf(ride.planeId).become(ride.plane);
        break;
      case Seat.gun:
        this.#battery.gunOf(ride.gunId).gun = ride.gun;
        break;
    }
  }

  /** Where a player is: in their seat, or on their own feet. */
  feetOf({ berth, soldier, look }: Fighter): Position {
    if (berth === null) {
      return soldier.body.feet;
    }
    switch (berth.seat) {
      case Seat.driver: {
        const { state } = this.garage.tankOf(berth);
        return driverFeet(state) ?? state.place;
      }
      case Seat.gunner:
        return gunnerFeet(this.garage.tankOf(berth).state);
      case Seat.pilot:
        return this.hangar.planeOf(berth.planeId).state.place;
      case Seat.gun: {
        const gun = this.#battery.gunOf(berth.gunId);
        return gunCrewFeet(gun.kind, gun.place, gunLook(gun, look).yaw);
      }
    }
  }

  /** Lets a player into the nearest vehicle with a free seat, or out of theirs. False where there is neither. */
  enterOrLeave(fighter: Fighter): boolean {
    if (fighter.berth !== null) {
      if (this.#canLeave(fighter.berth)) {
        this.leave(fighter);
      }
      return true;
    }
    const berth = seatInReach(fighter.team, fighter.soldier.body.feet, this.poses);
    switch (berth?.seat) {
      case Seat.driver:
      case Seat.gunner:
        this.garage.tankOf(berth).seat(berth.seat, fighter);
        break;
      case Seat.gun:
        this.#battery.gunOf(berth.gunId).gunnerId = fighter.id;
        break;
      // Nobody gets into an aircraft in the air.
      case Seat.pilot:
      case undefined:
        return false;
    }
    fighter.berth = berth;
    return true;
  }

  /** Puts a player into the vehicle that they asked for. Returns which way it looks, null if there is none. */
  arrive(fighter: Fighter): number | null {
    const { arrival } = fighter;
    fighter.arrival = null;
    const tank = this.garage.deploy(arrival, fighter);
    if (tank !== null) {
      fighter.berth = tank;
      return this.garage.tankOf(tank).state.yaw;
    }
    const plane = this.hangar.deploy(arrival, fighter);
    fighter.berth = plane;
    return plane === null ? null : this.hangar.planeOf(plane.planeId).state.yaw;
  }

  /** Lets somebody on foot ride along at the machine gun of a tank, if nobody does yet. */
  rideAlong(fighter: Fighter, tankId: number): void {
    const tank = this.garage.tankOf({ tankId });
    if (fighter.berth === null && tank.crew[Seat.gunner] === null) {
      tank.seat(Seat.gunner, fighter);
      fighter.berth = { seat: Seat.gunner, tankId };
    }
  }

  /** Sets a charge in the tank that a player has just left, unless somebody is still in it. */
  scuttle({ id, lastTankId }: Fighter): void {
    if (lastTankId !== null) {
      this.garage.tankOf({ tankId: lastTankId }).rig(id);
    }
  }

  /** Puts a player beside their vehicle, or under a parachute. Does nothing on foot. */
  leave(fighter: Fighter): void {
    const { berth } = fighter;
    if (berth === null) {
      return;
    }
    const feet = this.feetOf(fighter);
    fighter.berth = null;
    switch (berth.seat) {
      case Seat.driver:
      case Seat.gunner:
        fighter.lastTankId = berth.tankId;
        fighter.place(standingAt(this.garage.vacate(berth)));
        break;
      case Seat.pilot: {
        const plane = this.hangar.planeOf(berth.planeId);
        plane.abandon();
        fighter.place(bailedOut(plane));
        break;
      }
      case Seat.gun:
        this.#battery.gunOf(berth.gunId).gunnerId = null;
        fighter.place(standingAt(feet));
        break;
    }
  }

  /** Moves a player to the other seat of their tank, if they are in one and nobody has it. */
  changeSeat(fighter: Fighter, seat: typeof Seat.driver | typeof Seat.gunner): void {
    const { berth } = fighter;
    if (berth?.seat === Seat.driver || berth?.seat === Seat.gunner) {
      fighter.berth = this.garage.moved(berth, seat, fighter);
    }
  }

  /** Beyond the map nobody could land. */
  #canLeave(berth: Berth): boolean {
    return berth.seat !== Seat.pilot || isOverGround(this.hangar.planeOf(berth.planeId).state.place);
  }
}
