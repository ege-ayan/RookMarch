import { villageTanks } from "@rookmarch/shared/maps/village";
import { isFree, type Position } from "@rookmarch/shared/movement/collision";
import { alongHull, HULL, type Hull } from "@rookmarch/shared/movement/hulls";
import { PLAYER_HALF_WIDTH, STANDING } from "@rookmarch/shared/movement/player";
import { hullAsSent, type TankPose } from "@rookmarch/shared/protocol/poses";
import { TEAMS } from "@rookmarch/shared/team";
import type { Ride } from "@rookmarch/shared/vehicles/actor";
import { type Berth, seatInReach } from "@rookmarch/shared/vehicles/boarding";
import { overlaps } from "@rookmarch/shared/vehicles/footprint";
import { stepTank } from "@rookmarch/shared/vehicles/step-tank";
import { NO_ORDERS, Seat, type TankState } from "@rookmarch/shared/vehicles/tank";
import { gunnerFeet } from "@rookmarch/shared/vehicles/turret";
import { firstBlock } from "@rookmarch/shared/world/raycast";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { Fighter } from "./fighter.ts";
import { Tank } from "./tank.ts";

/** Where to get out, in metres to the right of the tank's middle and behind it. The best first. */
const EXITS = [
  [-2, 0],
  [2, 0],
  [-2, 2],
  [2, 2],
  [0, 3.5],
  [-2, -2],
  [2, -2],
  [0, -3.5],
] as const;

/** How far above the tracks someone may get out, for ground that rises there. */
const EXIT_RISES = [0.1, 0.6, 1.1, 1.6] as const;

/** Slower than this a tank only pushes people. */
const CRUSHING_SPEED = 2.5;

/** All tanks of a match and who sits in them. */
export class Garage {
  readonly #world: VoxelWorld;
  readonly #tanks: ReadonlyMap<number, Tank>;

  constructor(world: VoxelWorld) {
    this.#world = world;
    const homes = TEAMS.flatMap((team) => {
      const { places, yaw } = villageTanks(world, team);
      return places.map((feet) => ({ feet, yaw }));
    });
    this.#tanks = new Map(homes.map((home, id) => [id, new Tank(id, home)]));
  }

  /** The room that all tanks and wrecks take up, just as players are told it. */
  get hulls(): Hull[] {
    return this.#present().map(({ id, state: { place, yaw } }) => hullAsSent({ id, place, yaw }));
  }

  get poses(): TankPose[] {
    return this.#present().map(({ pose }) => pose);
  }

  tankOf({ tankId }: Pick<Berth, "tankId">): Tank {
    const tank = this.#tanks.get(tankId);
    if (tank === undefined) {
      throw new RangeError(`There is no tank ${tankId}.`);
    }
    return tank;
  }

  /** What a player works from their seat, null on foot. */
  rideOf({ berth }: Fighter): Ride | null {
    return berth === null ? null : this.tankOf(berth).rideFrom(berth.seat);
  }

  /** Where a player is: in their seat, or on their own feet. */
  feetOf({ berth, soldier }: Fighter): Position {
    if (berth === null) {
      return soldier.body.feet;
    }
    const { state } = this.tankOf(berth);
    return berth.seat === Seat.gunner ? gunnerFeet(state) : state.place;
  }

  /** Lets a player into the nearest tank with a free seat, or out of theirs. */
  enterOrLeave(fighter: Fighter): void {
    if (fighter.berth !== null) {
      this.leave(fighter);
      return;
    }
    const berth = seatInReach(fighter.team, fighter.soldier.body.feet, this.poses);
    if (berth !== null) {
      fighter.berth = berth;
      this.tankOf(berth).seat(berth.seat, fighter.id);
    }
  }

  /** Puts a player beside their tank. Does nothing on foot. */
  leave(fighter: Fighter): void {
    const { berth } = fighter;
    if (berth !== null) {
      const tank = this.tankOf(berth);
      tank.seat(berth.seat, null);
      fighter.berth = null;
      fighter.standAt(this.#exitOf(tank));
    }
  }

  /** Moves a player to the other seat of their tank, if nobody has it. */
  changeSeat(fighter: Fighter, seat: Seat): void {
    const { berth } = fighter;
    if (berth === null || berth.seat === seat) {
      return;
    }
    const tank = this.tankOf(berth);
    if (tank.crew[seat] === null) {
      tank.seat(berth.seat, null);
      tank.seat(seat, fighter.id);
      fighter.berth = { ...berth, seat };
    }
  }

  /** Lets one tick pass for every tank. Those that `isDriven` have already moved by their driver's commands. */
  step(isDriven: (driverId: number) => boolean): void {
    for (const tank of this.#tanks.values()) {
      tank.age();
      const driverId = tank.crew[Seat.driver];
      if (tank.isThere && (driverId === null || !isDriven(driverId))) {
        const others = this.hulls.filter(({ id }) => id !== tank.id);
        tank.roll(stepTank(this.#world, tank.state, NO_ORDERS, others).tank);
      }
      if (tank.isDue && this.#isHomeFree(tank)) {
        tank.renew();
      }
    }
  }

  /** The tank that is running someone over who stands there, or null. */
  crushing(feet: Position): Tank | null {
    return this.#present().find(({ isWhole, state }) => isWhole && isRunOver(state, feet)) ?? null;
  }

  #present(): Tank[] {
    return Array.from(this.#tanks.values()).filter(({ isThere }) => isThere);
  }

  #isHomeFree({ id, home }: Tank): boolean {
    const hull = { place: home.feet, yaw: home.yaw };
    return this.hulls.every((other) => other.id === id || !overlaps(hull, other));
  }

  #exitOf({ id, state }: Tank): Position {
    const { place, yaw } = state;
    const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
    const inside: Position = [place[0], place[1] + HULL.height - 0.5, place[2]];
    const others = this.hulls.filter((hull) => hull.id !== id);
    const exits = EXITS.flatMap(([across, along]) =>
      EXIT_RISES.map((rise): Position => {
        return [place[0] + across * cos + along * sin, place[1] + rise, place[2] + along * cos - across * sin];
      }),
    );
    const free = exits.find(
      (feet) =>
        isFree(this.#world, { feet, halfWidth: PLAYER_HALF_WIDTH, height: STANDING.height }) &&
        // Not through a wall into the house behind it.
        firstBlock(this.#world, inside, [feet[0], feet[1] + STANDING.eyes, feet[2]]) === null &&
        others.every((hull) => !isWithin(hull, feet, PLAYER_HALF_WIDTH)),
    );
    // From the top they slide down on whichever side there is room.
    return free ?? [place[0], place[1] + HULL.height, place[2]];
  }
}

/** Whether the front of a tank, or its rear when it backs up, runs into someone there. */
function isRunOver(tank: TankState, feet: Position): boolean {
  const hull = { place: tank.place, yaw: tank.yaw };
  const [, along] = alongHull(hull, feet[0], feet[2]);
  const isAtEnd = -along * Math.sign(tank.speed) > HULL.halfLength - 1;
  const isLevel = Math.abs(feet[1] - tank.place[1]) < 1.5;
  return Math.abs(tank.speed) > CRUSHING_SPEED && isAtEnd && isLevel && isWithin(hull, feet, 0.4);
}

function isWithin(hull: Pick<Hull, "place" | "yaw">, feet: Position, margin: number): boolean {
  const [across, along] = alongHull(hull, feet[0], feet[2]);
  return Math.abs(across) < HULL.halfWidth + margin && Math.abs(along) < HULL.halfLength + margin;
}
