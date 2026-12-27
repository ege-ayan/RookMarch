import { isOverGround } from "@rookmarch/shared/maps/landscape";
import type { Stage } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { Hull } from "@rookmarch/shared/movement/hulls";
import { standingAt } from "@rookmarch/shared/movement/player";
import { hullsAsSent, type VehiclePoses } from "@rookmarch/shared/protocol/poses";
import type { Ride } from "@rookmarch/shared/vehicles/actor";
import { berthFor, waitingVehicles } from "@rookmarch/shared/vehicles/arrival";
import { seatInReach } from "@rookmarch/shared/vehicles/boarding";
import { gunCrewFeet, gunLook } from "@rookmarch/shared/vehicles/fixed-gun";
import { type Berth, Seat } from "@rookmarch/shared/vehicles/seats";
import { gunnerFeet } from "@rookmarch/shared/vehicles/turret";

import { Battery } from "./battery.ts";
import type { Fighter } from "./fighter.ts";
import { Garage } from "./garage.ts";
import { bailedOut, Hangar } from "./hangar.ts";

/** All vehicles of a match, and who gets into and out of them. */
export class MotorPool {
  readonly garage: Garage;
  readonly hangar: Hangar;
  readonly #battery: Battery;

  readonly #stage: Stage;

  constructor(stage: Stage) {
    this.#stage = stage;
    this.garage = new Garage(stage);
    this.hangar = new Hangar(stage);
    this.#battery = new Battery(stage);
  }

  get poses(): VehiclePoses {
    return { tanks: this.garage.poses, planes: this.hangar.poses, guns: this.#battery.poses };
  }

  /** Lets what stands still sink to the ground, wherever that is after a blast. */
  settle(): void {
    this.hangar.settle();
    this.#battery.settle();
  }

  /** The room that everything on the ground takes up, just as players are told it. */
  get hulls(): Hull[] {
    return hullsAsSent(this.poses);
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
      case Seat.driver:
        return this.garage.tankOf(berth).state.place;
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

  /** Lets a player into the nearest vehicle with a free seat, or out of theirs. */
  enterOrLeave(fighter: Fighter): void {
    if (fighter.berth !== null) {
      if (this.#canLeave(fighter.berth)) {
        this.leave(fighter);
      }
      return;
    }
    const berth = seatInReach(fighter.team, fighter.soldier.body.feet, this.poses);
    if (berth !== null) {
      fighter.berth = berth;
      this.#take(berth, fighter);
    }
  }

  /** Puts a player who comes back into the vehicle that they asked for. Returns which way it looks, null if it is gone. */
  arrive(fighter: Fighter): number | null {
    const berth = berthFor(fighter.arrival, waitingVehicles(this.#stage.map, fighter.team, this.poses));
    fighter.arrival = null;
    if (berth === null) {
      return null;
    }
    fighter.berth = berth;
    this.#take(berth, fighter);
    return berth.seat === Seat.pilot
      ? this.hangar.planeOf(berth.planeId).state.yaw
      : this.garage.tankOf(berth).state.yaw;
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

  #take(berth: Berth, fighter: Fighter): void {
    switch (berth.seat) {
      case Seat.driver:
      case Seat.gunner:
        this.garage.tankOf(berth).seat(berth.seat, fighter);
        break;
      case Seat.pilot:
        this.hangar.planeOf(berth.planeId).launch(fighter.id);
        break;
      case Seat.gun:
        this.#battery.gunOf(berth.gunId).gunnerId = fighter.id;
        break;
    }
  }
}
