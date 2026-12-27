import { Kit } from "@rookmarch/shared/combat/kits";
import {
  type FlatPlace,
  type VehicleSite,
  villageGuns,
  villageHotspots,
  villageTankPosts,
  villageTanks,
} from "@rookmarch/shared/maps/village";
import type { Position } from "@rookmarch/shared/movement/collision";
import { hullsAsSent } from "@rookmarch/shared/protocol/poses";
import { asSent } from "@rookmarch/shared/protocol/quantities";
import type { ShotNews } from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Team } from "@rookmarch/shared/team";
import { GunKind } from "@rookmarch/shared/vehicles/fixed-gun";
import { Seat } from "@rookmarch/shared/vehicles/seats";
import type { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import type { Block, VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { Battle } from "../match/battle.ts";
import type { Random } from "./aim.ts";
import { Bot, type Post } from "./bot.ts";
import { DriveGrid } from "./drive-grid.ts";
import { raiders } from "./flak-duty.ts";
import { freeName } from "./names.ts";
import { Routes } from "./routes.ts";
import { metresBetween, type Person, type Scene } from "./scene.ts";
import { cellOf, type WalkGrid } from "./walk-grid.ts";

/** Metres. */
const EARSHOT = 40;
const FLAK_CALL = 90;
const TANK_CALL = 60;
/** Every so many ticks someone is sent where nobody is yet. */
const CALL_TICKS = 30;
/** Further from where it first stood than this, a tank is no longer one to be sent to, in metres. */
const PARKED_METRES = 3;
/** Nobody can walk to where a tank stands, only so many metres to one side of its middle. */
const BESIDE_TANK = 2.5;
/** Bots notice this often that a vehicle stands in their way. */
const PARKING_TICKS = TICKS_PER_SECOND;

/** Bots leave the scopes to people: nobody likes to be shot from afar by a machine. */
const BOT_KITS = [Kit.rifleman, Kit.shockTrooper, Kit.support, Kit.antiTank, Kit.shotgunner] as const;

type TankSite = VehicleSite<TankKind>;

/** The soldiers of both teams that nobody plays. */
export class Squad {
  readonly #battle: Battle;
  readonly #world: VoxelWorld;
  readonly #intact: WalkGrid;
  readonly #random: Random;
  readonly #hotspots = villageHotspots();
  readonly #tankPosts = villageTankPosts();
  readonly #tankSites: readonly TankSite[];
  readonly #intactDrive: DriveGrid;
  readonly #bots = new Map<number, Bot>();
  #grid: WalkGrid;
  #routes: Routes;
  #driveGrid: DriveGrid;
  #driveRoutes: Routes;

  /** `grid` is that of the world as it was built. */
  constructor(battle: Battle, world: VoxelWorld, grid: WalkGrid, random: Random) {
    this.#battle = battle;
    this.#world = world;
    this.#intact = grid;
    this.#random = random;
    this.#tankSites = villageTanks(world);
    this.#grid = grid.over(world);
    this.#routes = this.#routesOver(this.#grid);
    this.#intactDrive = DriveGrid.over(world);
    this.#driveGrid = this.#intactDrive.over(world);
    this.#driveRoutes = new Routes(this.#driveGrid, this.#tankPosts);
  }

  get bots(): Bot[] {
    return Array.from(this.#bots.values());
  }

  sizeOf(team: Team): number {
    return this.bots.filter(({ fighter }) => fighter.team === team).length;
  }

  recruit(id: number, team: Team): void {
    const { fighter } = this.#battle.enlist(id, { team, kit: this.#missingKit(team) });
    const taken = this.bots.map(({ name }) => name);
    this.#bots.set(id, new Bot(freeName(team, taken), fighter, this.#random));
  }

  /** The kit that the fewest bots of a team have. */
  #missingKit(team: Team): Kit {
    const kits = this.bots.filter(({ fighter }) => fighter.team === team).map(({ fighter }) => fighter.kit);
    const countOf = (kit: Kit): number => kits.filter((other) => other === kit).length;
    return BOT_KITS.reduce<Kit>((least, kit) => (countOf(kit) < countOf(least) ? kit : least), BOT_KITS[0]);
  }

  /** Takes one bot out of a team, someone who waits to come back if there is one. */
  dismiss(team: Team): void {
    const members = this.bots.filter(({ fighter }) => fighter.team === team);
    const leaver = members.find(({ fighter }) => !fighter.isAlive) ?? members.at(-1);
    if (leaver !== undefined) {
      this.#bots.delete(leaver.fighter.id);
      this.#battle.discharge(leaver.fighter);
    }
  }

  /** Someone fires. */
  heard({ shooterId, from }: ShotNews): void {
    const shooter = this.#battle.fighters.find(({ id }) => id === shooterId);
    for (const bot of this.#bots.values()) {
      const { team, soldier } = bot.fighter;
      if (shooter !== undefined && team !== shooter.team && metresBetween(soldier.body.feet, from) < EARSHOT) {
        bot.alert(from, this.#battle.tick);
      }
    }
  }

  hurt(victimId: number, from: Position): void {
    this.#bots.get(victimId)?.alert(from, this.#battle.tick);
  }

  /** The ground has changed. */
  changed(blocks: readonly Block[]): void {
    const places = blocks.map(({ place }) => place);
    this.#grid.resurvey(places);
    this.#routes.spoil();
    this.#driveGrid.resurvey(places);
    this.#driveRoutes.spoil();
  }

  /** The world is whole again. */
  restart(): void {
    this.#grid = this.#intact.over(this.#world);
    this.#routes = this.#routesOver(this.#grid);
    this.#driveGrid = this.#intactDrive.over(this.#world);
    this.#driveRoutes = new Routes(this.#driveGrid, this.#tankPosts);
  }

  /** Lets every bot give its command for the next tick. */
  think(): void {
    const { tick } = this.#battle;
    if (this.#bots.size === 0) {
      return;
    }
    if (tick % PARKING_TICKS === 0 && this.#grid.parkOn(hullsAsSent(this.#battle.vehicles))) {
      this.#routes.spoil();
    }
    this.#routes.step(tick);
    this.#driveRoutes.step(tick);
    const scene = this.#scene();
    if (tick % CALL_TICKS === 0) {
      this.#manFlaks(scene);
      this.#manTanks(scene);
    }
    for (const bot of this.#bots.values()) {
      const { commands } = bot.fighter;
      const command = { sequence: commands.lastCommand + 1, input: asSent(bot.think(scene)) };
      commands.add({ seenTick: tick, commands: [command] });
    }
  }

  #scene(): Scene {
    const { tick, fighters, poses, vehicles } = this.#battle;
    const places = new Map(poses.map(({ id, feet }) => [id, feet]));
    const people = fighters.flatMap(({ id, team, isAlive, berth, soldier }): Person[] => {
      const isHidden = berth?.seat === Seat.driver || berth?.seat === Seat.pilot;
      const { feet, velocity, isCrouched } = soldier.body;
      const isWalking = berth === null;
      return isAlive && !isHidden
        ? [
            {
              id,
              team,
              feet: places.get(id) ?? feet,
              velocity: isWalking ? velocity : [0, 0, 0],
              isCrouched: isWalking && isCrouched,
            },
          ]
        : [];
    });
    return {
      tick,
      world: this.#world,
      grid: this.#grid,
      routes: this.#routes,
      hotspots: this.#hotspots,
      drives: { routes: this.#driveRoutes, goals: this.#tankPosts.length },
      people,
      vehicles,
      isSmokeBetween: (from, to) => this.#battle.isSmokeBetween(from, to),
      hasFriendlyFire: this.#battle.hasFriendlyFire,
    };
  }

  /** Sends the nearest bot to each free gun of a team with enemy aircraft above it. */
  #manFlaks(scene: Scene): void {
    for (const { id, kind, make, place, gunnerId } of scene.vehicles.guns) {
      if (kind === GunKind.flak) {
        const isNeeded = gunnerId === null && raiders(scene, make).length > 0;
        this.#man(
          { goal: this.#hotspots.length + id, berth: { seat: Seat.gun, gunId: id } },
          isNeeded ? make : null,
          place,
          FLAK_CALL,
        );
      }
    }
  }

  /** Sends drivers to the tanks that wait at the bases, but leaves one of them to the people in a team. */
  #manTanks({ vehicles }: Scene): void {
    const firstGoal = this.#hotspots.length + vehicles.guns.length;
    const left = new Set<Team>();
    for (const [id, { team, place }] of this.#tankSites.entries()) {
      const tank = vehicles.tanks.find((pose) => pose.id === id);
      const isWaiting =
        tank !== undefined &&
        tank.driverId === null &&
        tank.health > 0 &&
        Math.hypot(tank.place[0] - place[0], tank.place[2] - place[2]) < PARKED_METRES;
      const isLeft = isWaiting && team !== null && !left.has(team) && this.#hasPeople(team);
      if (isLeft) {
        left.add(team);
      }
      this.#man(
        { goal: firstGoal + id, berth: { seat: Seat.driver, tankId: id } },
        isWaiting && !isLeft ? team : null,
        place,
        TANK_CALL,
      );
    }
  }

  #hasPeople(team: Team): boolean {
    return this.#battle.fighters.some((fighter) => fighter.team === team && !this.#bots.has(fighter.id));
  }

  /** Lets somebody of `team` go to a post, or calls them back when it is null. */
  #man(post: Post, team: Team | null, place: Position, reach: number): void {
    const sent = this.bots.find((bot) => bot.post?.goal === post.goal);
    const isWayTo = ({ fighter }: Bot): boolean => this.#routes.distance(fighter.soldier.body.feet, post.goal) !== null;
    if (sent !== undefined) {
      sent.post = team !== null && isWayTo(sent) ? sent.post : null;
      return;
    }
    if (team === null) {
      return;
    }
    const [nearest] = this.bots
      .filter((bot) => bot.fighter.team === team && bot.isFree && isWayTo(bot))
      .map((bot) => ({ bot, metres: metresBetween(bot.fighter.soldier.body.feet, place) }))
      .filter(({ metres }) => metres < reach)
      .toSorted((one, other) => one.metres - other.metres);
    if (nearest !== undefined) {
      nearest.bot.post = post;
    }
  }

  /** The ways to the guns and then to the tanks come after those to the hotspots. */
  #routesOver(grid: WalkGrid): Routes {
    const guns = villageGuns(this.#world).map(({ place: [x, , z] }) => [x, z] as const);
    const tanks = this.#tankSites.map((site) => besideTank(site, this.#tankSites, grid));
    return new Routes(grid, [...this.#hotspots, ...guns, ...tanks]);
  }
}

/** Where to get into a tank that waits at its base: beside it, where neither a wall nor another tank is in the way. */
function besideTank({ place: [x, y, z] }: TankSite, sites: readonly TankSite[], grid: WalkGrid): FlatPlace {
  const isOpen = (side: number): boolean => {
    const cell = cellOf([x, y, z + side]);
    const isTaken = sites.some(({ place }) => Math.hypot(place[0] - x, place[2] - z - side) < BESIDE_TANK);
    return !isTaken && grid.placeOf(cell)[1] === y && grid.waysFrom(cell).length > 0;
  };
  return [x, z + (isOpen(BESIDE_TANK) ? BESIDE_TANK : -BESIDE_TANK)];
}
