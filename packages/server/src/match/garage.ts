import { carSites, type Stage, tankSites } from "@rookmarch/shared/maps/stage";
import { isFree, type Position } from "@rookmarch/shared/movement/collision";
import { alongHull, type Hull, type HullSize } from "@rookmarch/shared/movement/hulls";
import { PLAYER_HALF_WIDTH, STANDING } from "@rookmarch/shared/movement/player";
import { hullsAsSent, type TankPose } from "@rookmarch/shared/protocol/poses";
import type { Team } from "@rookmarch/shared/team";
import { type Arrival, isArrivalIn } from "@rookmarch/shared/vehicles/arrival";
import { crushedOnTheMove, overlaps } from "@rookmarch/shared/vehicles/footprint";
import { Seat, type TankBerth, type TankSeat } from "@rookmarch/shared/vehicles/seats";
import { stepTank } from "@rookmarch/shared/vehicles/step-tank";
import { NO_ORDERS, type TankState } from "@rookmarch/shared/vehicles/tank";
import { tankHull } from "@rookmarch/shared/vehicles/tank-hulls";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import { tankModel } from "@rookmarch/shared/vehicles/vehicle-model";
import { firstBlock } from "@rookmarch/shared/world/raycast";
import type { Block, VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { Kept } from "./depot.ts";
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
const CRUSHING_SPEED = { tank: 2.5, car: 7 } as const;

/** All tanks of a match. */
export class Garage {
  readonly #world: VoxelWorld;
  readonly #tanks: ReadonlyMap<number, Tank>;

  constructor(stage: Stage) {
    this.#world = stage.world;
    const sites = [...tankSites(stage), ...carSites(stage)];
    this.#tanks = new Map(sites.map((site, id) => [id, new Tank(id, site)]));
    this.#parkCars();
  }

  get poses(): TankPose[] {
    return this.#present().map(({ pose }) => pose);
  }

  /** Puts every car that is gone, or that has been left somewhere, back to where it belongs. */
  #parkCars(): void {
    for (const tank of this.#tanks.values()) {
      const isWaiting = tank.site.kind === TankKind.car && tank.isReady;
      if (isWaiting && this.#hullsBut(tank.id).every((other) => !overlaps(tank.site, other))) {
        tank.deploy(tank.site);
      }
    }
  }

  /** What a team has in all, in the field or not. */
  keptBy(team: Team): Kept[] {
    return this.#ownedBy(team).map(({ kept }) => kept);
  }

  /** Brings a tank with a player at its wheel. Null when none is ready, or when there is no room for it. */
  deploy(arrival: Arrival, player: { id: number; team: Team }): TankBerth | null {
    const owned = this.#ownedBy(player.team);
    const tank = owned.find((one) => one.isReady && isArrivalIn(tankModel(one.site), arrival));
    if (tank === undefined) {
      return null;
    }
    const hulls = this.#hullsBut(tank.id);
    const site = [tank, ...owned]
      .map((one) => one.site)
      .find((place) => hulls.every((other) => !overlaps(place, other)));
    if (site === undefined) {
      return null;
    }
    tank.deploy(site);
    tank.seat(Seat.driver, player);
    return { tankId: tank.id, seat: Seat.driver };
  }

  /** Clears away all wrecks of a team and everything that nobody sits in, and has it ready again. */
  fetchBack(team: Team): void {
    for (const tank of this.#ownedBy(team).filter(({ isCrewed }) => !isCrewed)) {
      tank.fetchBack();
    }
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
    tank.vacate(seat);
    return this.#exitOf(tank);
  }

  /** Moves a player to another seat of their tank, unless somebody has it. Returns the seat they are in then. */
  moved(berth: TankBerth, seat: TankSeat, player: { id: number; team: Team }): TankBerth {
    const tank = this.tankOf(berth);
    if (tank.crew[seat] !== null) {
      return berth;
    }
    tank.vacate(berth.seat);
    tank.seat(seat, player);
    return { ...berth, seat };
  }

  /**
   * Lets one tick pass for every tank. Those that `isDriven` have already moved by their driver's commands.
   * Returns those whose charge goes off.
   */
  step(isDriven: (driverId: number) => boolean): Tank[] {
    for (const tank of this.#tanks.values()) {
      tank.age();
      const driverId = tank.crew[Seat.driver];
      if (tank.isThere && (driverId === null || !isDriven(driverId))) {
        tank.roll(stepTank(this.#world, tank.state, NO_ORDERS, this.#hullsBut(tank.id)).tank);
      }
    }
    this.#parkCars();
    return this.#present().filter(({ blownUpBy, isWhole }) => blownUpBy !== null && isWhole);
  }

  /** What each tank that moves is driving through, or only this one. */
  breaking(tankId: number | null = null): { tank: Tank; blocks: Block[] }[] {
    return this.#present()
      .filter(({ id }) => tankId === null || id === tankId)
      .map((tank) => ({ tank, blocks: crushedOnTheMove(this.#world, tank.state) }))
      .filter(({ blocks }) => blocks.length > 0);
  }

  /** The tank that is running someone over who stands there, or null. */
  crushing(feet: Position): Tank | null {
    return this.#present().find(({ isWhole, state }) => isWhole && isRunOver(state, feet)) ?? null;
  }

  #hullsBut(id: number): Hull[] {
    return hullsAsSent(this.poses.filter((tank) => tank.id !== id));
  }

  #present(): Tank[] {
    return Array.from(this.#tanks.values()).filter(({ isThere }) => isThere);
  }

  #ownedBy(team: Team): Tank[] {
    return Array.from(this.#tanks.values()).filter(({ site }) => {
      return site.make === team && site.kind !== TankKind.car;
    });
  }

  #exitOf({ id, state }: Tank): Position {
    const { place, yaw } = state;
    const { height } = tankHull(state).size;
    const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
    const inside: Position = [place[0], place[1] + height - 0.5, place[2]];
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
        others.every((hull) => !isWithin(hull, hull.size, feet, PLAYER_HALF_WIDTH)),
    );
    // From the top they slide down on whichever side there is room.
    return free ?? [place[0], place[1] + height, place[2]];
  }
}

/** Whether the front of a tank, or its rear when it backs up, runs into someone there. */
function isRunOver(tank: TankState, feet: Position): boolean {
  const hull = { place: tank.place, yaw: tank.yaw };
  const { size } = tankHull(tank);
  const isFast = Math.abs(tank.speed) > (tank.kind === TankKind.car ? CRUSHING_SPEED.car : CRUSHING_SPEED.tank);
  const [, along] = alongHull(hull, feet[0], feet[2]);
  const isAtEnd = -along * Math.sign(tank.speed) > size.halfLength - 1;
  const isLevel = Math.abs(feet[1] - tank.place[1]) < 1.5;
  return isFast && isAtEnd && isLevel && isWithin(hull, size, feet, 0.4);
}

function isWithin(hull: Pick<Hull, "place" | "yaw">, size: HullSize, feet: Position, margin: number): boolean {
  const [across, along] = alongHull(hull, feet[0], feet[2]);
  return Math.abs(across) < size.halfWidth + margin && Math.abs(along) < size.halfLength + margin;
}
