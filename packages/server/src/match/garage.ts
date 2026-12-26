import { villageTanks } from "@rookmarch/shared/maps/village";
import { isFree, type Position } from "@rookmarch/shared/movement/collision";
import { alongHull, HULL, type Hull } from "@rookmarch/shared/movement/hulls";
import { PLAYER_HALF_WIDTH, STANDING } from "@rookmarch/shared/movement/player";
import { hullsAsSent, type TankPose } from "@rookmarch/shared/protocol/poses";
import { TEAMS } from "@rookmarch/shared/team";
import { overlaps } from "@rookmarch/shared/vehicles/footprint";
import { Seat, type TankBerth, type TankSeat } from "@rookmarch/shared/vehicles/seats";
import { stepTank } from "@rookmarch/shared/vehicles/step-tank";
import { NO_ORDERS, type TankState } from "@rookmarch/shared/vehicles/tank";
import { firstBlock } from "@rookmarch/shared/world/raycast";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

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

/** All tanks of a match. */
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

  get poses(): TankPose[] {
    return this.#present().map(({ pose }) => pose);
  }

  tankOf({ tankId }: Pick<TankBerth, "tankId">): Tank {
    const tank = this.#tanks.get(tankId);
    if (tank === undefined) {
      throw new RangeError(`There is no tank ${tankId}.`);
    }
    return tank;
  }

  /** Empties a seat. Returns where whoever sat there gets out. */
  vacate({ tankId, seat }: TankBerth): Position {
    const tank = this.tankOf({ tankId });
    tank.seat(seat, null);
    return this.#exitOf(tank);
  }

  /** Moves a player to another seat of their tank, unless somebody has it. Returns the seat they are in then. */
  moved(berth: TankBerth, seat: TankSeat, playerId: number): TankBerth {
    const tank = this.tankOf(berth);
    if (tank.crew[seat] !== null) {
      return berth;
    }
    tank.seat(berth.seat, null);
    tank.seat(seat, playerId);
    return { ...berth, seat };
  }

  /**
   * Lets one tick pass for every tank, among the hulls of other vehicles. Those that `isDriven` have
   * already moved by their driver's commands.
   */
  step(isDriven: (driverId: number) => boolean, hulls: readonly Hull[]): void {
    for (const tank of this.#tanks.values()) {
      tank.age();
      const driverId = tank.crew[Seat.driver];
      if (tank.isThere && (driverId === null || !isDriven(driverId))) {
        const others = [...hulls, ...this.#hullsBut(tank.id)];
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

  #hullsBut(id: number): Hull[] {
    return hullsAsSent({ tanks: this.poses.filter((tank) => tank.id !== id), planes: [] });
  }

  #present(): Tank[] {
    return Array.from(this.#tanks.values()).filter(({ isThere }) => isThere);
  }

  #isHomeFree({ id, home }: Tank): boolean {
    const hull = { place: home.feet, yaw: home.yaw };
    return this.#hullsBut(id).every((other) => !overlaps(hull, other));
  }

  #exitOf({ id, state }: Tank): Position {
    const { place, yaw } = state;
    const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
    const inside: Position = [place[0], place[1] + HULL.height - 0.5, place[2]];
    const others = this.#hullsBut(id);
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
