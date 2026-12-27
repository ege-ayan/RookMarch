import { Kit } from "@rookmarch/shared/combat/kits";
import type { FlatPlace, VehicleSite } from "@rookmarch/shared/maps/game-map";
import { gunSites, type Stage, tankSites, teamsOf } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import { hullsAsSent } from "@rookmarch/shared/protocol/poses";
import { asSent } from "@rookmarch/shared/protocol/quantities";
import type { ShotNews } from "@rookmarch/shared/protocol/server-message";
import type { BotPlan } from "@rookmarch/shared/room-plan";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Team } from "@rookmarch/shared/team";
import { GunKind } from "@rookmarch/shared/vehicles/fixed-gun";
import { Seat } from "@rookmarch/shared/vehicles/seats";
import type { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import type { BlockPlace } from "@rookmarch/shared/world/voxel-world";

import type { Arena } from "../match/arena.ts";
import type { Battle } from "../match/battle.ts";
import type { Random } from "./aim.ts";
import { Bot, type Post } from "./bot.ts";
import type { DriveGrid } from "./drive-grid.ts";
import { raiders } from "./flak-duty.ts";
import { freeName, isNameOf } from "./names.ts";
import { Routes } from "./routes.ts";
import { metresBetween, type Person, type Scene } from "./scene.ts";
import { cellOf, type WalkGrid } from "./walk-grid.ts";

/** Metres. */
const EARSHOT = 40;
const FLAK_CALL = 90;
const TANK_CALL = 60;
/** A tank that is there only once in a match is worth a longer way. */
const PRIZE_CALL = 110;
/** Every so many ticks someone is sent where nobody is yet. */
const CALL_TICKS = 30;
/** Further from where it first stood than this, a tank is no longer one to be sent to, in metres. */
const PARKED_METRES = 3;
/** Nobody can walk to where a tank stands, only so many metres to one side of its middle. */
const BESIDE_TANK = 2.5;
/** Bots notice this often that a vehicle stands in their way. */
const PARKING_TICKS = TICKS_PER_SECOND;

/** What bots without a kit of their own choose from. They leave the scopes to people. */
const BOT_KITS = [Kit.rifleman, Kit.shockTrooper, Kit.support, Kit.antiTank, Kit.shotgunner] as const;

type TankSite = VehicleSite<TankKind>;

/** What bots know of the ground that they fight on, which changes with every blast. */
type Terrain = {
  stage: Stage;
  tankSites: readonly TankSite[];
  grid: WalkGrid;
  /** The ways to the hotspots, then to the guns, and then to the tanks. */
  routes: Routes;
  driveGrid: DriveGrid;
  driveRoutes: Routes;
};

type Call = { team: Team; isNeeded: boolean; place: Position; reach: number };

/** The soldiers of both teams that nobody plays. */
export class Squad {
  readonly #battle: Battle;
  readonly #random: Random;
  readonly #bots = new Map<number, Bot>();
  #terrain: Terrain;

  constructor(battle: Battle, arena: Arena, random: Random) {
    this.#battle = battle;
    this.#random = random;
    this.#terrain = terrainOf(battle.stage, arena);
  }

  get bots(): Bot[] {
    return Array.from(this.#bots.values());
  }

  sizeOf(team: Team): number {
    return this.bots.filter(({ fighter }) => fighter.team === team).length;
  }

  /** Lets the first of these play for a team, as many as there are places. */
  staff(team: Team, plans: readonly BotPlan[], places: number, freeId: () => number): void {
    const members = this.bots.filter(({ fighter }) => fighter.team === team);
    for (const bot of members.filter(({ plan }) => !plans.includes(plan))) {
      this.#discharge(bot);
    }
    const wanted = Math.min(places, plans.length);
    while (this.sizeOf(team) > wanted) {
      this.#dismiss(team);
    }
    const employed = new Set(this.bots.map(({ plan }) => plan));
    const missing = plans.filter((plan) => !employed.has(plan));
    for (const plan of missing.slice(0, wanted - this.sizeOf(team))) {
      this.recruit(freeId(), team, plan);
    }
  }

  recruit(id: number, team: Team, plan: BotPlan): void {
    const { fighter } = this.#battle.enlist(id, { team, kit: plan.kit ?? this.#missingKit(team) });
    const taken = this.bots.map(({ name }) => name);
    this.#bots.set(id, new Bot(freeName(team, taken), fighter, { plan, random: this.#random }));
  }

  /** The kit that the fewest bots of a team have. */
  #missingKit(team: Team): Kit {
    const kits = this.bots.filter(({ fighter }) => fighter.team === team).map(({ fighter }) => fighter.kit);
    const countOf = (kit: Kit): number => kits.filter((other) => other === kit).length;
    return BOT_KITS.reduce<Kit>((least, kit) => (countOf(kit) < countOf(least) ? kit : least), BOT_KITS[0]);
  }

  /** Takes one bot out of a team, someone who waits to come back if there is one. */
  #dismiss(team: Team): void {
    const members = this.bots.filter(({ fighter }) => fighter.team === team);
    const leaver = members.find(({ fighter }) => !fighter.isAlive) ?? members.at(-1);
    if (leaver !== undefined) {
      this.#discharge(leaver);
    }
  }

  #discharge({ fighter }: Bot): void {
    this.#bots.delete(fighter.id);
    this.#battle.discharge(fighter);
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

  /** The ground at these blocks has changed. */
  changed(places: readonly BlockPlace[]): void {
    const { grid, routes, driveGrid, driveRoutes } = this.#terrain;
    grid.resurvey(places);
    routes.spoil();
    driveGrid.resurvey(places);
    driveRoutes.spoil();
  }

  /** The next match begins, in a world that is whole and maybe for another team. */
  restart(arena: Arena): void {
    this.#terrain = terrainOf(this.#battle.stage, arena);
    const names: string[] = [];
    for (const bot of this.#bots.values()) {
      bot.name = isNameOf(bot.fighter.team, bot.name) ? bot.name : freeName(bot.fighter.team, names);
      names.push(bot.name);
      bot.post = null;
    }
  }

  /** Lets every bot give its command for the next tick. */
  think(): void {
    const { tick } = this.#battle;
    if (this.#bots.size === 0) {
      return;
    }
    const { grid, routes, driveRoutes } = this.#terrain;
    if (tick % PARKING_TICKS === 0 && grid.parkOn(hullsAsSent(this.#battle.vehicles))) {
      routes.spoil();
    }
    routes.step(tick);
    driveRoutes.step(tick);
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
    const { stage, grid, routes, driveRoutes } = this.#terrain;
    return {
      tick,
      world: stage.world,
      grid,
      routes,
      hotspots: stage.map.hotspots,
      drives: { routes: driveRoutes, goals: stage.map.tankPosts.length },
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
        const post = { goal: scene.hotspots.length + id, berth: { seat: Seat.gun, gunId: id } };
        this.#man(post, { team: make, isNeeded, place, reach: FLAK_CALL });
      }
    }
  }

  /** Sends drivers to the tanks that wait at the bases, but leaves one of them to the people in a team. Both teams race for what is nobody's. */
  #manTanks({ vehicles, hotspots }: Scene): void {
    const firstGoal = hotspots.length + vehicles.guns.length;
    const left = new Set<Team>();
    for (const [id, { team, place }] of this.#terrain.tankSites.entries()) {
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
      const post = { goal: firstGoal + id, berth: { seat: Seat.driver, tankId: id } };
      const call = { isNeeded: isWaiting && !isLeft, place, reach: team === null ? PRIZE_CALL : TANK_CALL };
      for (const called of team === null ? teamsOf(this.#terrain.stage.map) : [team]) {
        this.#man(post, { team: called, ...call });
      }
    }
  }

  #hasPeople(team: Team): boolean {
    return this.#battle.fighters.some((fighter) => fighter.team === team && !this.#bots.has(fighter.id));
  }

  /** Lets somebody of a team go to a post within `reach` of them, or calls them back when nobody is needed there. */
  #man(post: Post, { team, isNeeded, place, reach }: Call): void {
    const sent = this.bots.find((bot) => bot.fighter.team === team && bot.post?.goal === post.goal);
    const isWayTo = ({ fighter }: Bot): boolean =>
      this.#terrain.routes.distance(fighter.soldier.body.feet, post.goal) !== null;
    if (sent !== undefined) {
      sent.post = isNeeded && isWayTo(sent) ? sent.post : null;
      return;
    }
    if (!isNeeded) {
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
}

function terrainOf(stage: Stage, arena: Arena): Terrain {
  const sites = tankSites(stage);
  const grid = arena.walkGrid.over(stage.world);
  const driveGrid = arena.driveGrid.over(stage.world);
  const guns = gunSites(stage).map(({ place: [x, , z] }) => [x, z] as const);
  const tanks = sites.map((site) => besideTank(site, sites, grid));
  return {
    stage,
    tankSites: sites,
    grid,
    routes: new Routes(grid, [...stage.map.hotspots, ...guns, ...tanks]),
    driveGrid,
    driveRoutes: new Routes(driveGrid, stage.map.tankPosts),
  };
}

/** Where to get into a tank that waits at its base: beside it, where neither a wall nor another tank is in the way. */
function besideTank({ place: [x, y, z], yaw }: TankSite, sites: readonly TankSite[], grid: WalkGrid): FlatPlace {
  const besideAt = (side: number): FlatPlace => [
    x + side * Math.abs(Math.cos(yaw)),
    z + side * Math.abs(Math.sin(yaw)),
  ];
  const isOpen = (side: number): boolean => {
    const [besideX, besideZ] = besideAt(side);
    const cell = cellOf([besideX, y, besideZ]);
    const isTaken = sites.some(({ place }) => Math.hypot(place[0] - besideX, place[2] - besideZ) < BESIDE_TANK);
    return !isTaken && grid.placeOf(cell)[1] === y && grid.waysFrom(cell).length > 0;
  };
  return besideAt(isOpen(BESIDE_TANK) ? BESIDE_TANK : -BESIDE_TANK);
}
