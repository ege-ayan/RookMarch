import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { PRESETS, Trade } from "@rookmarch/shared/combat/loadouts";
import type { FlatPlace } from "@rookmarch/shared/maps/game-map";
import { CLARITY } from "@rookmarch/shared/maps/hour";
import { carSites, isAtBase, planeSites, type Stage, tankSites, teamsOf } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import { isSwimming } from "@rookmarch/shared/movement/swimming";
import { type GunPose, hullsAsSent, type TankPose } from "@rookmarch/shared/protocol/poses";
import { asSent } from "@rookmarch/shared/protocol/quantities";
import type { ShotNews } from "@rookmarch/shared/protocol/server-message";
import type { BotPlan } from "@rookmarch/shared/room-plan";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { BASE_POINT, frontPoint } from "@rookmarch/shared/spawn-points";
import type { Team } from "@rookmarch/shared/team";
import { arrivalIn } from "@rookmarch/shared/vehicles/arrival";
import { GUN_TRAITS, GunKind } from "@rookmarch/shared/vehicles/fixed-gun";
import type { PlaneState } from "@rookmarch/shared/vehicles/plane";
import { PlaneKind } from "@rookmarch/shared/vehicles/plane-kinds";
import { isSameBerth, Seat, VehicleKind } from "@rookmarch/shared/vehicles/seats";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import type { VehicleModel } from "@rookmarch/shared/vehicles/vehicle-model";
import type { BlockPlace } from "@rookmarch/shared/world/voxel-world";
import { holderOf, type ZoneState } from "@rookmarch/shared/zones";

import type { Arena } from "../match/arena.ts";
import type { Battle } from "../match/battle.ts";
import type { Random } from "./aim.ts";
import { Bot, type Post } from "./bot.ts";
import type { DriveGrid } from "./drive-grid.ts";
import { FirstPick } from "./first-pick.ts";
import { raiders } from "./flak-duty.ts";
import { type FirstGoals, goalsOnFoot } from "./goals.ts";
import { isInArc } from "./gun-duty.ts";
import { freeName, isNameOf } from "./names.ts";
import { peopleAsPrey, tanksAsPrey } from "./prey.ts";
import { Routes } from "./routes.ts";
import { flatMetres, metresBetween, type Objective, type Person, type Scene } from "./scene.ts";
import type { WalkGrid } from "./walk-grid.ts";

/** Metres. */
const EARSHOT = 40;
const FLAK_CALL = 130;
const GUN_CALL = 45;
const HEAVY_GUN_CALL = 90;
const REPAIR_CALL = 60;
const CAR_CALL = 45;
/** A light vehicle is still where it came within this many metres. */
const PARKED_METRES = 5;
/** A gun is worth manning with an enemy so far in front of it. */
const GUN_REACH = { least: 12, most: 110, tanks: 210 } as const;
/** Somebody can still ride along in a tank that is this near to where it came. */
const BOARDING_METRES = 45;
/** The next aircraft waits until the last one is this far from where they come. */
const RUNWAY_METRES = 70;
/** Crews that have waited for the people to choose come on foot if there is nothing for them after so long. */
const CREW_TICKS = TICKS_PER_SECOND * 8;
/** Every so many ticks someone is sent where nobody is yet. */
const CALL_TICKS = 30;
/** Tanks go to so many of the places around each zone. With fewer they all queue for the same one. */
const POSTS_PER_ZONE = 3;
/** No more than this share of a team is busy with vehicles and guns, and fewer where only those on foot take a zone. */
const CREW_SHARE = { battle: 0.35, zones: 0.25 } as const;
/** Besides these, so many of a team take a light vehicle, which is of no use to anybody where it stands. */
const CAR_CREW = 2;
/**
 * How bots heed what people point out: how near it must be to somewhere that they know the way to, and to them, in
 * metres, how likely each of them does, and how many at most.
 */
const HEEDED = { fromGoal: 45, fromBot: 170, chance: 0.6, most: 3 } as const;
/** How often a bot comes back at a zone that its team holds, and how long before that it makes up its mind. */
const FORWARD_CHANCE = 0.55;
const CHOOSING_TICKS = TICKS_PER_SECOND;
/** For so long the fight is around the same place. */
const FRONT_TICKS = TICKS_PER_SECOND * 70;
/** Bots notice this often that a vehicle stands in their way. */
const PARKING_TICKS = TICKS_PER_SECOND;
/** Whatever is slower stands, in metres per second. */
const STANDING_SPEED = 0.5;

/** What bots without a trade of their own choose from. They leave the scopes to people. */
const BOT_TRADES = [Trade.rifleman, Trade.assault, Trade.gunner, Trade.tankHunter, Trade.shotgunner] as const;

/** What bots know of the ground that they fight on, which changes with every blast. */
type Terrain = {
  stage: Stage;
  grid: WalkGrid;
  /** The ways to the hotspots, then to the guns, the strongholds and the light vehicles. */
  routes: Routes;
  firstGoal: FirstGoals;
  supplies: readonly number[];
  driveGrid: DriveGrid;
  driveRoutes: Routes;
  /** All goals of tanks, and those around the zones. */
  posts: readonly number[];
  postsAtZones: readonly number[];
  /** Where each tank and each aircraft comes, by their numbers. */
  tanksAt: readonly Position[];
  planesAt: readonly Position[];
  carsAt: readonly Position[];
};

type Call = { team: Team; isNeeded: boolean; place: Position; reach: number };

/** The soldiers of both teams that nobody plays. */
export class Squad {
  readonly #battle: Battle;
  readonly #random: Random;
  readonly #bots = new Map<number, Bot>();
  #terrain: Terrain;
  /** Which of the zones' places the fight is around, and until which tick. */
  #frontPlace = 0;
  #frontUntil = 0;
  #firstPick = new FirstPick();
  /** Those who wait at the start to come in whatever the people leave, and until when. Null before the start. */
  #crews: { bots: readonly Bot[]; until: number } | null = null;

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
    const { fighter } = this.#battle.enlist(id, { team, loadouts: PRESETS[plan.trade ?? this.#missingTrade(team)] });
    fighter.respawnsByItself = true;
    const taken = this.bots.map(({ name }) => name);
    this.#bots.set(id, new Bot(freeName(team, taken), fighter, { plan, random: this.#random }));
  }

  /** The trade that the fewest bots of a team have. */
  #missingTrade(team: Team): Trade {
    const trades = this.bots.filter(({ fighter }) => fighter.team === team).map(({ fighter }) => fighter.trade);
    const countOf = (trade: Trade): number => trades.filter((other) => other === trade).length;
    return BOT_TRADES.reduce<Trade>((least, one) => (countOf(one) < countOf(least) ? one : least), BOT_TRADES[0]);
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
    this.#frontUntil = 0;
    this.#firstPick = new FirstPick();
    this.#crews = null;
    this.#terrain = terrainOf(this.#battle.stage, arena);
    const names: string[] = [];
    for (const bot of this.#bots.values()) {
      bot.name = isNameOf(bot.fighter.team, bot.name) ? bot.name : freeName(bot.fighter.team, names);
      names.push(bot.name);
      bot.post = null;
    }
  }

  /** People have pointed something out to a team. A few of its bots that are near go there, if there is a way. */
  heed(team: Team, place: Position): void {
    const { hotspots } = this.#terrain.stage.map;
    const spots = [...hotspots.map((spot, goal) => ({ goal, place: spot })), ...this.#strongholds()];
    const [nearest] = spots
      .map(({ goal, place: spot }) => ({ goal, metres: flatMetres(spot, [place[0], place[2]]) }))
      .toSorted((one, other) => one.metres - other.metres);
    if (nearest === undefined || nearest.metres > HEEDED.fromGoal) {
      return;
    }
    const listeners = this.bots
      .filter((bot) => bot.fighter.team === team && bot.isFree)
      .map((bot) => ({ bot, metres: metresBetween(bot.fighter.soldier.body.feet, place) }))
      .filter(({ metres }) => metres < HEEDED.fromBot && this.#random() < HEEDED.chance)
      .toSorted((one, other) => one.metres - other.metres);
    for (const { bot } of listeners.slice(0, HEEDED.most)) {
      bot.goTo(nearest.goal);
    }
  }

  /** Lets bots that have just died choose where they come back. Not all of them, as vehicles need crews at the base. */
  #chooseSpawns(): void {
    const { map } = this.#terrain.stage;
    for (const { fighter } of this.bots.filter((bot) => !bot.fighter.isAlive)) {
      if (fighter.respawnTicks === CHOOSING_TICKS) {
        // Zones are where a match is decided. The outskirts are far from everything.
        const ahead = this.#battle
          .openPoints(fighter.team)
          .filter((point) => point !== BASE_POINT && (point <= map.zones.length || point === frontPoint(map)));
        const among = this.#random() < FORWARD_CHANCE ? ahead : [];
        fighter.spawnPoint = among[Math.floor(this.#random() * among.length)] ?? BASE_POINT;
      }
    }
  }

  /** Lets every bot give its command for the next tick. */
  think(): void {
    const { tick } = this.#battle;
    if (this.#bots.size === 0) {
      return;
    }
    const { grid, routes, driveRoutes } = this.#terrain;
    if (tick % PARKING_TICKS === 0 && grid.parkOn(hullsAsSent(this.#standing()))) {
      routes.spoil();
    }
    routes.step(tick);
    driveRoutes.step(tick);
    this.#chooseSpawns();
    const isPicked = this.#firstPick.isOver(tick, this.#battle.fighters);
    this.#holdCrews(tick, isPicked);
    const scene = this.#scene();
    if (tick % CALL_TICKS === 0) {
      this.#manFlaks(scene);
      this.#mendGuns(scene);
      this.#manGuns(scene);
      this.#crewTanks(scene);
    }
    if (isPicked && tick % CALL_TICKS === 0) {
      this.#manCars(scene);
      this.#manVehicles();
    }
    for (const bot of this.#bots.values()) {
      const { commands } = bot.fighter;
      const command = { sequence: commands.lastCommand + 1, input: asSent(bot.think(scene)) };
      commands.add({ seenTick: tick, commands: [command] });
    }
  }

  /** Keeps those who will drive and fly off the field until people have chosen, as they would be far from the base by then. */
  #holdCrews(tick: number, isPicked: boolean): void {
    this.#crews ??= { bots: isPicked ? [] : this.#keepCrews(), until: Number.POSITIVE_INFINITY };
    const { bots, until } = this.#crews;
    if (isPicked && until === Number.POSITIVE_INFINITY) {
      this.#crews = { bots, until: tick + CREW_TICKS };
    }
    if (tick >= until) {
      for (const { fighter } of bots) {
        fighter.respawnsByItself = true;
      }
      this.#crews = { bots: [], until };
    }
  }

  #keepCrews(): Bot[] {
    const crews = teamsOf(this.#terrain.stage.map).flatMap((team) => {
      const vehicles = this.#battle.stocksOf(team).reduce((sum, { ready }) => sum + ready, 0);
      return this.bots
        .filter(({ fighter }) => fighter.team === team)
        .slice(0, Math.min(vehicles, this.#mostBusy(team)));
    });
    for (const { fighter } of crews) {
      fighter.respawnsByItself = false;
      this.#battle.keepBack(fighter);
    }
    return crews;
  }

  /** Vehicles that stand in the way. The others are gone before anybody has found a way around them. */
  #standing(): TankPose[] {
    return this.#battle.vehicles.tanks.filter(({ speed }) => Math.abs(speed) < STANDING_SPEED);
  }

  #scene(): Scene {
    const { tick, fighters, poses, vehicles } = this.#battle;
    const places = new Map(poses.map(({ id, feet }) => [id, feet]));
    const lit = new Set(poses.filter(({ isLit }) => isLit).map(({ id }) => id));
    const cars = new Set(vehicles.tanks.filter(({ kind }) => kind === TankKind.car).map(({ id }) => id));
    const people = fighters.flatMap(({ id, team, isAlive, berth, soldier }): Person[] => {
      const isHidden = berth?.seat === Seat.pilot || (berth?.seat === Seat.driver && !cars.has(berth.tankId));
      const { feet, velocity, isCrouched, isProne } = soldier.body;
      const isWalking = berth === null;
      return isAlive && !isHidden
        ? [
            {
              id,
              team,
              feet: places.get(id) ?? feet,
              velocity: isWalking ? velocity : [0, 0, 0],
              isCrouched: isWalking && isCrouched,
              isProne: isWalking && isProne,
              isSwimming: isWalking && isSwimming(soldier.body),
              isLit: lit.has(id),
            },
          ]
        : [];
    });
    const { stage, grid, routes, driveGrid, driveRoutes, posts, postsAtZones, supplies } = this.#terrain;
    const flights = new Map(
      this.bots.flatMap(({ fighter }): [number, PlaneState][] => {
        const { ride } = this.#battle.actorOf(fighter);
        return ride?.seat === Seat.pilot ? [[ride.planeId, ride.plane]] : [];
      }),
    );
    return {
      tick,
      world: stage.world,
      grid,
      routes,
      hotspots: stage.map.hotspots,
      front: this.#front(stage.map.zones, tick),
      zones: this.#objectives(),
      strongholds: this.#strongholds(),
      beaconsOf: (team) => this.#battle.beacons.seenBy(team, tick),
      supplies,
      drives: { ground: driveGrid, routes: driveRoutes, goals: this.#battle.zones.length > 0 ? postsAtZones : posts },
      people,
      vehicles,
      flights,
      isSmokeBetween: (from, to) => this.#battle.isSmokeBetween(from, to),
      hasFriendlyFire: this.#battle.hasFriendlyFire,
      clarity: CLARITY[this.#battle.hour],
      lit,
    };
  }

  /** It moves on in an order that nobody can know. */
  #front(places: readonly FlatPlace[], tick: number): FlatPlace | null {
    if (tick >= this.#frontUntil) {
      this.#frontPlace = Math.floor(this.#random() * places.length);
      this.#frontUntil = tick + FRONT_TICKS;
    }
    return places[this.#frontPlace] ?? null;
  }

  #objectives(): Objective[] {
    const { hotspots, zones } = this.#terrain.stage.map;
    return this.#battle.zones.flatMap((zone, index) => {
      const place = zones[index];
      const goal = place === undefined ? -1 : hotspots.findIndex((spot) => flatMetres(spot, place) === 0);
      return place === undefined || goal < 0 ? [] : [{ goal, place, holder: holderOf(zone) }];
    });
  }

  #strongholds(): Objective[] {
    const { stage, firstGoal } = this.#terrain;
    return this.#battle.strongholds.flatMap((state: ZoneState, index) => {
      const place = stage.map.strongholds[index]?.at;
      return place === undefined ? [] : [{ goal: firstGoal.strongholds + index, place, holder: holderOf(state) }];
    });
  }

  /** Sends the nearest bot to each free gun of a team with enemy aircraft above it. */
  #manFlaks(scene: Scene): void {
    for (const { id, kind, make, place, gunnerId, health } of scene.vehicles.guns) {
      if (kind === GunKind.flak) {
        const isNeeded = gunnerId === null && health > 0 && raiders(scene, make).length > 0;
        const post = { goal: this.#terrain.firstGoal.guns + id, berth: { seat: Seat.gun, gunId: id } };
        this.#man(post, { team: make, isNeeded, place, reach: FLAK_CALL });
      }
    }
  }

  /** Sends somebody to a machine gun or a heavy gun that enemies come in front of, whichever side set it up. */
  #manGuns(scene: Scene): void {
    for (const gun of scene.vehicles.guns.filter(({ kind }) => kind !== GunKind.flak)) {
      const post = { goal: this.#terrain.firstGoal.guns + gun.id, berth: { seat: Seat.gun, gunId: gun.id } };
      for (const team of teamsOf(this.#terrain.stage.map)) {
        const isNeeded = gun.gunnerId === null && gun.health > 0 && isThreatened(scene, gun, team);
        const reach = gun.kind === GunKind.heavy ? HEAVY_GUN_CALL : GUN_CALL;
        this.#man(post, { team, isNeeded, place: gun.place, reach });
      }
    }
  }

  /** Sends somebody with a repair kit to a gun that nobody can use any more. */
  #mendGuns({ vehicles }: Scene): void {
    const hasKit = ({ fighter: { soldier } }: Bot): boolean => {
      return soldier.arms.thrown === Weapon.repairKit && soldier.arms.thrownLeft > 0;
    };
    for (const { id, kind, make, place, health } of vehicles.guns) {
      const post = { goal: this.#terrain.firstGoal.guns + id, berth: null };
      const isNeeded = health < GUN_TRAITS[kind].health / 2;
      this.#man(post, { team: make, isNeeded, place, reach: REPAIR_CALL }, hasKit);
    }
  }

  /** Two at a time take a light vehicle: one to drive, and one for its gun. */
  #manCars({ vehicles }: Scene): void {
    const { carsAt, firstGoal } = this.#terrain;
    for (const [index, from] of carsAt.entries()) {
      const car = vehicles.tanks.find((tank) => isParkedAt(tank, from));
      const goal = firstGoal.cars + index;
      if (car === undefined) {
        this.#callOff(goal);
        continue;
      }
      const call = { team: car.team ?? car.make, place: from, reach: CAR_CALL };
      const { id: tankId, driverId, gunnerId } = car;
      this.#man({ goal, berth: { seat: Seat.driver, tankId } }, { ...call, isNeeded: driverId === null });
      this.#man({ goal, berth: { seat: Seat.gunner, tankId } }, { ...call, isNeeded: gunnerId === null });
    }
  }

  /** Lets bots come in the tanks and aircraft of their team. */
  #manVehicles(): void {
    for (const team of teamsOf(this.#terrain.stage.map)) {
      const ready = this.#battle.stocksOf(team).flatMap(({ model, ready: count }) => {
        return Array.from({ length: count }, () => model);
      });
      const { tanks, planes } = this.#battle.vehicles;
      const driven = tanks.filter(({ team: own, kind, driverId }) => {
        return own === team && kind !== TankKind.car && driverId !== null;
      });
      const flown = planes.filter(({ make, pilotId }) => make === team && pilotId !== null);
      // As few can be spared, aircraft get their turn before a second tank.
      const { tank, plane } = VehicleKind;
      for (const type of flown.length < driven.length ? [plane, tank] : [tank, plane]) {
        this.#manOne(
          team,
          type,
          ready.filter((model) => model.type === type),
        );
      }
    }
  }

  /** Whether a team can do without another one of those who walk. */
  #canSpare(team: Team): boolean {
    const members = this.#battle.fighters.filter((fighter) => fighter.team === team);
    // Whoever mends something is soon back.
    const busy = members.filter(({ id, berth, arrival }) => {
      return berth !== null || arrival !== null || (this.#bots.get(id)?.post?.berth ?? null) !== null;
    });
    return busy.length - this.#carCrew(team) < this.#mostBusy(team);
  }

  /** How many of a team may be busy with vehicles and guns at once, besides those in light vehicles. */
  #mostBusy(team: Team): number {
    const share = this.#battle.zones.length === 0 ? CREW_SHARE.battle : CREW_SHARE.zones;
    return Math.floor(this.#battle.fighters.filter((fighter) => fighter.team === team).length * share);
  }

  #canSend(team: Team, { goal, berth }: Post): boolean {
    if (goal >= this.#terrain.firstGoal.cars) {
      return this.#carCrew(team) < CAR_CREW;
    }
    return berth === null || this.#canSpare(team);
  }

  /** How many of a team are in light vehicles or on their way to one. */
  #carCrew(team: Team): number {
    const { fighters, vehicles } = this.#battle;
    const cars = new Set(vehicles.tanks.filter(({ kind }) => kind === TankKind.car).map(({ id }) => id));
    const { firstGoal } = this.#terrain;
    return fighters.filter(({ id, team: own, berth }) => {
      const isAboard = berth !== null && "tankId" in berth && cars.has(berth.tankId);
      return own === team && (isAboard || (this.#bots.get(id)?.post?.goal ?? 0) >= firstGoal.cars);
    }).length;
  }

  /** One at a time. They leave one to the people in the team: the heaviest tank, and the fighter. */
  #manOne(team: Team, type: VehicleKind, ready: readonly VehicleModel[]): void {
    const left = this.#hasPeople(team) ? (ready.find(isBest) ?? ready.at(-1)) : null;
    const choice = ready.filter((model) => model !== left);
    const wanted = choice[Math.floor(this.#random() * choice.length)];
    const isWaiting = type === VehicleKind.plane && !this.#isRunwayFree();
    const pilot = wanted === undefined || isWaiting ? undefined : this.#crewFor(team, type);
    if (wanted !== undefined && pilot !== undefined) {
      this.#battle.book(pilot.fighter, arrivalIn(wanted));
      pilot.fighter.respawnsByItself = true;
    }
  }

  #isRunwayFree(): boolean {
    const { planes } = this.#battle.vehicles;
    return this.#terrain.planesAt.every((from) =>
      planes.every(({ place }) => metresBetween(place, from) > RUNWAY_METRES),
    );
  }

  /** Someone who is still at the base, or else waits to come back. Nobody while another one is about to come. */
  #crewFor(team: Team, type: VehicleKind): Bot | undefined {
    const members = this.bots.filter(({ fighter }) => fighter.team === team);
    if (!this.#canSpare(team) || members.some(({ fighter }) => fighter.arrival?.type === type)) {
      return undefined;
    }
    const isWaiting = ({ fighter }: Bot): boolean => !fighter.isAlive && fighter.arrival === null;
    return members.find((bot) => this.#isHome(bot)) ?? members.find(isWaiting);
  }

  #isHome(bot: Bot): boolean {
    const { team, soldier } = bot.fighter;
    return bot.isFree && isAtBase(this.#terrain.stage, team, soldier.body.feet);
  }

  /** Lets somebody ride along in each tank that has just come. The people in a team do that themselves. */
  #crewTanks({ vehicles }: Scene): void {
    for (const { id, team, driverId, gunnerId, place, health } of vehicles.tanks) {
      const from = this.#terrain.tanksAt[id];
      const isNew = from !== undefined && metresBetween(place, from) < BOARDING_METRES;
      if (team === null || driverId === null || gunnerId !== null || health === 0 || !isNew || !this.#canSpare(team)) {
        continue;
      }
      const isLeftToPeople = this.#battle.fighters.some((fighter) => {
        return fighter.team === team && fighter.id !== driverId && !this.#bots.has(fighter.id);
      });
      const mate = isLeftToPeople ? undefined : this.bots.find((bot) => bot.fighter.team === team && this.#isHome(bot));
      if (mate !== undefined) {
        this.#battle.rideAlong(mate.fighter, id);
      }
    }
  }

  #hasPeople(team: Team): boolean {
    return this.#battle.fighters.some((fighter) => fighter.team === team && !this.#bots.has(fighter.id));
  }

  /** Nobody has to go there any more. */
  #callOff(goal: number): void {
    for (const bot of this.bots.filter(({ post }) => post?.goal === goal)) {
      bot.post = null;
    }
  }

  /** Lets somebody of a team go to a post within `reach` of them, or calls them back when nobody is needed there. */
  #man(post: Post, { team, isNeeded, place, reach }: Call, isFit: (bot: Bot) => boolean = () => true): void {
    const sent = this.bots.find((bot) => bot.fighter.team === team && bot.post !== null && isSamePost(bot.post, post));
    const isWayTo = ({ fighter }: Bot): boolean =>
      this.#terrain.routes.distance(fighter.soldier.body.feet, post.goal) !== null;
    if (sent !== undefined) {
      sent.post = isNeeded && isWayTo(sent) ? sent.post : null;
      return;
    }
    if (!(isNeeded && this.#canSend(team, post))) {
      return;
    }
    const [nearest] = this.bots
      .filter((bot) => bot.fighter.team === team && bot.isFree && isFit(bot) && isWayTo(bot))
      .map((bot) => ({ bot, metres: metresBetween(bot.fighter.soldier.body.feet, place) }))
      .filter(({ metres }) => metres < reach)
      .toSorted((one, other) => one.metres - other.metres);
    if (nearest !== undefined) {
      nearest.bot.post = post;
    }
  }
}

function isSamePost(one: Post, other: Post): boolean {
  return one.goal === other.goal && (one.berth === other.berth || isSameBerth(one.berth, other.berth));
}

/** Whether something is a light vehicle that has not been driven away from there. */
function isParkedAt({ kind, health, place }: TankPose, from: Position): boolean {
  return kind === TankKind.car && health > 0 && metresBetween(place, from) < PARKED_METRES;
}

/** What bots leave to people if they can. */
function isBest({ type, kind }: VehicleModel): boolean {
  return type === VehicleKind.tank ? kind === TankKind.heavy : kind === PlaneKind.fighter;
}

/** Whether enemies of a team are where a gun can fire at them. A heavy one is for tanks. */
function isThreatened(scene: Scene, gun: GunPose, team: Team): boolean {
  const isHeavy = gun.kind === GunKind.heavy;
  const enemies = isHeavy ? tanksAsPrey(scene, team) : peopleAsPrey(scene, team);
  return enemies.some(({ place }) => {
    const metres = metresBetween(gun.place, place);
    const isInReach = metres > GUN_REACH.least && metres < (isHeavy ? GUN_REACH.tanks : GUN_REACH.most);
    return isInReach && isInArc(gun, gun.place, place);
  });
}

function terrainOf(stage: Stage, arena: Arena): Terrain {
  const grid = arena.walkGrid.over(stage.world);
  const driveGrid = arena.driveGrid.over(stage.world);
  const { hotspots, tankPosts, zones, supplies } = stage.map;
  const posts = Array.from(tankPosts.keys());
  const { goals, firstGoal } = goalsOnFoot(stage, grid);
  return {
    stage,
    grid,
    routes: new Routes(grid, goals, arena.savedWays.walking),
    firstGoal,
    supplies: supplies.flatMap((place) => {
      const goal = hotspots.findIndex((spot) => flatMetres(spot, place) === 0);
      return goal < 0 ? [] : [goal];
    }),
    driveGrid,
    driveRoutes: new Routes(driveGrid, tankPosts, arena.savedWays.driving),
    posts,
    postsAtZones: postsNear(zones, tankPosts),
    tanksAt: tankSites(stage).map(({ place }) => place),
    planesAt: planeSites(stage).map(({ place }) => place),
    carsAt: carSites(stage).map(({ place }) => place),
  };
}

/** The posts closest to each zone, by their numbers. */
function postsNear(zones: readonly FlatPlace[], posts: readonly FlatPlace[]): number[] {
  const nearest = zones.flatMap((zone) => {
    return Array.from(posts.entries())
      .toSorted(([, one], [, other]) => flatMetres(one, zone) - flatMetres(other, zone))
      .slice(0, POSTS_PER_ZONE)
      .map(([post]) => post);
  });
  return Array.from(new Set(nearest));
}
