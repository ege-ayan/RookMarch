import { ARSENAL, Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Bullet } from "@rookmarch/shared/combat/bullet";
import type { DroppedWeapon } from "@rookmarch/shared/combat/dropped-weapons";
import { dropped, idle, stepSoldier } from "@rookmarch/shared/combat/soldier";
import { isHandiwork } from "@rookmarch/shared/combat/utilities";
import { type Breach, shatter, takeOut } from "@rookmarch/shared/destruction/shatter";
import type { FootballState, GoalNews } from "@rookmarch/shared/football/football-state";
import type { Medal } from "@rookmarch/shared/honours";
import { Hour } from "@rookmarch/shared/maps/hour";
import { isAtBase, type Stage, teamsOf } from "@rookmarch/shared/maps/stage";
import { directionOf, lookAlong } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { healthAfterFall } from "@rookmarch/shared/movement/falls";
import type { Hull } from "@rookmarch/shared/movement/hulls";
import { type PlayerInput, type PlayerState, Slot } from "@rookmarch/shared/movement/player";
import type { CratePose, PlayerPose, VehiclePoses } from "@rookmarch/shared/protocol/poses";
import { asSentPlace } from "@rookmarch/shared/protocol/quantities";
import {
  type BurstNews,
  type CrushNews,
  DEAD_OF_THE_NIGHT,
  type HitNews,
  HitPart,
  KillMeans,
  type KillNews,
  type ShotNews,
  type StrikeNews,
  type WreckNews,
} from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { BASE_POINT, flagOfPoint, frontOf, openPoints } from "@rookmarch/shared/spawn-points";
import { type Standings, WRECK_POINTS } from "@rookmarch/shared/standings";
import { STRONGHOLD_POINTS } from "@rookmarch/shared/strongholds";
import type { Team } from "@rookmarch/shared/team";
import { type Actor, stepActor } from "@rookmarch/shared/vehicles/actor";
import type { Arrival, Stock } from "@rookmarch/shared/vehicles/arrival";
import { type Engine, FOOTBALL_ENGINE, STOCK_ENGINE } from "@rookmarch/shared/vehicles/engine";
import { type Berth, Seat, type TankBerth, VehicleKind } from "@rookmarch/shared/vehicles/seats";
import { faultsFrom } from "@rookmarch/shared/vehicles/tank-insides";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import type { Aimed } from "@rookmarch/shared/vehicles/turret";
import { firedWith } from "@rookmarch/shared/vehicles/vehicle-fire";
import { planeModel, tankModel } from "@rookmarch/shared/vehicles/vehicle-model";
import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";
import { Material } from "@rookmarch/shared/world/material";
import type { Block, BlockBox, BlockPlace, VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { CAPTURE_POINTS, type ZoneState } from "@rookmarch/shared/zones";

import { Beacons } from "./beacons.ts";
import type { SeenCommand } from "./command-queue.ts";
import { FieldWork, type Fire } from "./field-work.ts";
import { Fighter, type Outfit } from "./fighter.ts";
import { Football, type FootballEvent, FootballEventKind, type Toucher } from "./football.ts";
import { Honours } from "./honours.ts";
import { MotorPool } from "./motor-pool.ts";
import type { Plane } from "./plane.ts";
import {
  type Burst,
  type Combatant,
  type Dent,
  type Harm,
  type Hole,
  type Injury,
  Projectiles,
  type Scrap,
  type Shooter,
  together,
} from "./projectiles.ts";
import { type MatchLength, Scoreboard } from "./scoreboard.ts";
import { type Spawn, Spawns } from "./spawns.ts";
import { Strongholds } from "./strongholds.ts";
import type { Tank } from "./tank.ts";
import { Zones } from "./zones.ts";

/** From the middle of an aircraft towards its nose. */
const ENGINE_METRES = 3;

/** What happens in a battle, for those it concerns. */
export type BattleEvents = {
  fired: (shot: ShotNews) => void;
  hit: (shooterId: number, news: HitNews) => void;
  hurt: (victimId: number, from: Position) => void;
  killed: (news: KillNews) => void;
  wrecked: (news: WreckNews) => void;
  /** Called once the world has broken there. */
  burst: (news: BurstNews, breach: Breach) => void;
  /** A tank has driven through something. The world has broken there already. */
  crushed: (news: CrushNews, breach: Breach) => void;
  /** Where somebody has hit a tank, and what that has done. */
  struck: (shooterId: number, news: StrikeNews) => void;
  honoured: (playerId: number, medals: readonly Medal[]) => void;
  /** Someone has built something. The world has changed there already. */
  built: (blocks: readonly Block[]) => void;
  /** A team has pushed the bomb into the goal of the other one. */
  scored: (news: GoalNews) => void;
  respawned: (playerId: number, spawn: Spawn) => void;
  /** The next match begins, with everyone at their base and the world whole again. */
  restarted: () => void;
};

/** So many blocks fit into one message. */
const MOST_BLOCKS_AT_ONCE = 0xff;
/** Nothing is built nearer to somebody than this, in metres. */
const ELBOW_ROOM = { aside: 0.9, above: 2.2, below: 0.5 } as const;

const NO_ZONES: readonly ZoneState[] = [];

/** All that anybody plays football in. */
const FOOTBALL_TANK: Arrival = { type: VehicleKind.tank, kind: TankKind.medium };
/** Whoever loses their tank is back sooner than in a battle, as so few others play. */
const SUBSTITUTION_TICKS = TICKS_PER_SECOND * 4;
/** For whoever scores. Their team gets one. */
const GOAL_POINTS = 3;

/** Ids from here on belong to enemies who are no fighters. */
export const FIRST_FOE_ID = 0x1_00;

/** Enemies who are no fighters, such as the dead of a night, and the rules that come with them. */
export type Foes = {
  /** Who of them can be hit. Their ids begin with `FIRST_FOE_ID`. */
  readonly targets: readonly Combatant[];
  /** One of them is hit. Returns what the shooter is told, null if there is nobody any more. */
  injured: (injury: Injury) => HitNews | null;
  /** Someone would die of this. True when something else happens to them instead. */
  saves: (victim: Fighter) => boolean;
  /** Whether nobody can be hurt now. */
  readonly areAllSafe: boolean;
  /** Something has burst, or has come to rest that somebody has thrown. */
  landed: (burst: Burst) => void;
  /** Someone comes into the fight, or back into it. */
  equip: (fighter: Fighter) => void;
  /** These blocks have been broken or built. */
  groundChanged: (blocks: readonly Block[]) => void;
  /** Lets a tick pass. */
  step: () => void;
};

/** `seenTick` is the tick at which the shooter saw the others. */
type Shot = { fighter: Fighter; bullets: readonly Bullet[]; seenTick: number };

/** The rules of the fight between two teams, one match after the other. */
export class Battle {
  /** What people have pointed out to their teams. */
  readonly beacons = new Beacons();
  /** Whether weapons and tanks hurt friends too. */
  hasFriendlyFire = false;
  hour: Hour = Hour.day;
  #foes: Foes | null = null;
  readonly #events: BattleEvents;
  readonly #nextStage: (last: Stage) => Stage;
  #stage: Stage;
  #spawns: Spawns;
  #vehicles: MotorPool;
  #projectiles: Projectiles;
  #fieldWork: FieldWork;
  /** Null in a match that is not about them. */
  #zones: Zones | null = null;
  /** Null in a match that is not about it. */
  #football: Football | null = null;
  #strongholds: Strongholds;
  readonly #scoreboard = new Scoreboard();
  #honours: Honours;
  readonly #fighters = new Map<number, Fighter>();
  readonly #fire: Omit<Fire, "hasFriendlyFire"> = {
    injure: (injury) => {
      this.injure(injury);
    },
    explodeFor: (shooter, weapon, place) => {
      this.explodeFor(shooter, weapon, place);
    },
    fireFor: (shooter, bullet) => {
      this.fireFor(shooter, bullet);
    },
  };
  #tick = 0;

  /** `nextStage` tells where the match after one on the last stage takes place, which must be as it was built. */
  constructor(stage: Stage, events: BattleEvents, nextStage: (last: Stage) => Stage = repaired) {
    this.#stage = stage;
    this.#events = events;
    this.#nextStage = nextStage;
    this.#spawns = new Spawns(stage);
    this.#vehicles = new MotorPool(stage);
    this.#projectiles = new Projectiles(stage.world);
    this.#fieldWork = new FieldWork(stage);
    this.#strongholds = new Strongholds(stage);
    this.#honours = this.#newHonours();
  }

  #newHonours(): Honours {
    return new Honours({
      honoured: this.#events.honoured,
      entitled: (id, title) => {
        this.#scoreboard.entitle(id, title);
      },
    });
  }

  /** The points where a team may come in now. */
  openPoints(team: Team): number[] {
    return openPoints(this.#stage.map, this, team);
  }

  /** Where the match takes place. Another one after a restart. */
  get stage(): Stage {
    return this.#stage;
  }

  /** Lets these in as well. From then on the fight lasts until `finish`. */
  invite(foes: Foes): void {
    this.#foes = foes;
    this.#scoreboard.isEndless = true;
  }

  /** From now on the teams earn their points by holding the zones of the map. */
  contestZones(): void {
    this.#zones = new Zones(this.#stage);
    this.#scoreboard.isByGrants = true;
  }

  /** From now on everybody sits in a tank, nobody can shoot anybody, and only goals count. */
  playFootball(): void {
    this.#football = new Football(teamsOf(this.#stage.map));
    this.#scoreboard.isByGrants = true;
  }

  /** How long a match takes at most, and how many points end it before that. */
  limit(length: MatchLength): void {
    this.#scoreboard.limit(length);
  }

  /** Ends the fight. The next one begins after a while. */
  finish(): void {
    this.#scoreboard.finish(this.#tick);
  }

  get #world(): VoxelWorld {
    return this.#stage.world;
  }

  get tick(): number {
    return this.#tick;
  }

  get #engine(): Engine {
    return this.#football === null ? STOCK_ENGINE : FOOTBALL_ENGINE;
  }

  get standings(): Standings {
    return this.#scoreboard.standings;
  }

  /** None in a match that is not about them. */
  get zones(): readonly ZoneState[] {
    return this.#zones?.states ?? NO_ZONES;
  }

  /** Null in a match that is not about it. */
  get football(): FootballState | null {
    return this.#football?.state ?? null;
  }

  get strongholds(): readonly ZoneState[] {
    return this.#strongholds.states;
  }

  get fighters(): Fighter[] {
    return Array.from(this.#fighters.values());
  }

  get poses(): PlayerPose[] {
    const present = this.fighters.filter(({ isChoosing }) => !isChoosing);
    return present.map((fighter) => ({
      ...fighter.pose,
      feet: this.#bodyOf(fighter),
      isMarked: this.#fieldWork.isMarked(fighter.id, this.#tick),
    }));
  }

  get vehicles(): VehiclePoses {
    return this.#vehicles.poses;
  }

  /** What a team can come back in. */
  stocksOf(team: Team): Stock[] {
    return this.#vehicles.stocksOf(team, this.#tick);
  }

  get crates(): CratePose[] {
    return this.#fieldWork.crates;
  }

  /** The weapons that lie on the ground. The same list until anything changes. */
  get droppedWeapons(): readonly DroppedWeapon[] {
    return this.#fieldWork.dropped.all;
  }

  isSmokeBetween(from: Position, to: Position): boolean {
    return this.#fieldWork.isSmokeBetween(from, to);
  }

  /** Everything that a player predicts. */
  actorOf(fighter: Fighter): Actor {
    return { soldier: fighter.soldier, ride: this.#vehicles.rideOf(fighter) };
  }

  enlist(id: number, outfit: Outfit): { fighter: Fighter; spawn: Spawn } {
    const spawn = this.#spawnFor(outfit.team);
    const fighter = new Fighter(id, outfit, spawn);
    this.#fighters.set(id, fighter);
    this.#foes?.equip(fighter);
    this.#scoreboard.add(id);
    if (this.#football !== null) {
      fighter.respawnsByItself = true;
      return { fighter, spawn: { ...spawn, yaw: this.#mount(fighter) ?? spawn.yaw } };
    }
    return { fighter, spawn };
  }

  /** Lets somebody choose what to come in before they begin, now and in every match after this. */
  askFirst(fighter: Fighter): void {
    fighter.getsToChoose = true;
    this.keepBack(fighter);
  }

  /** Takes somebody off the field until they come in. */
  keepBack(fighter: Fighter): void {
    this.#vehicles.leave(fighter);
    fighter.letChoose(this.#spawnFor(fighter.team));
  }

  /** Someone wants to come in this. At their base they get it at once, and else with their next life. */
  book(fighter: Fighter, arrival: Arrival): void {
    if (this.#football !== null) {
      return;
    }
    fighter.arrival = arrival;
    const { isAlive, isDown, berth, team, soldier } = fighter;
    const canBoard = isAlive && !isDown && berth === null && isAtBase(this.#stage, team, soldier.body.feet);
    const yaw = arrival !== null && canBoard ? this.#vehicles.arrive(fighter) : null;
    if (yaw !== null) {
      this.#events.respawned(fighter.id, { feet: soldier.body.feet, yaw });
    }
  }

  /** Lets somebody who is still at their base ride along in a tank of their team that has just come. */
  rideAlong(fighter: Fighter, tankId: number): void {
    if (fighter.isAlive && isAtBase(this.#stage, fighter.team, fighter.soldier.body.feet)) {
      this.#vehicles.rideAlong(fighter, tankId);
    }
  }

  discharge(fighter: Fighter): void {
    this.#vehicles.leave(fighter);
    this.#fighters.delete(fighter.id);
    this.#scoreboard.remove(fighter.id);
    this.#honours.forget(fighter.id);
  }

  /** Lets somebody go on for another team, from its base and with the next life. */
  transfer(fighter: Fighter, team: Team): void {
    this.#vehicles.leave(fighter);
    fighter.team = team;
    fighter.arrival = null;
    fighter.spawnPoint = BASE_POINT;
    if (fighter.getsToChoose) {
      this.askFirst(fighter);
    } else if (fighter.isAlive) {
      fighter.die();
      this.#substitute(fighter);
    }
  }

  /** Begins the next match at once. */
  restart(): void {
    const [formerWest] = teamsOf(this.#stage.map);
    this.#stage = this.#nextStage(this.#stage);
    const [west, east] = teamsOf(this.#stage.map);
    for (const fighter of this.#fighters.values()) {
      // Friends stay together, on the same side of the map.
      fighter.team = fighter.team === formerWest ? west : east;
    }
    this.#spawns = new Spawns(this.#stage);
    this.#vehicles = new MotorPool(this.#stage);
    this.#projectiles = new Projectiles(this.#world);
    this.#fieldWork = new FieldWork(this.#stage);
    this.#strongholds = new Strongholds(this.#stage);
    this.#zones = this.#zones === null ? null : new Zones(this.#stage);
    this.#football = this.#football === null ? null : new Football([west, east]);
    this.#scoreboard.restart(this.#tick);
    this.#honours = this.#newHonours();
    this.beacons.clear();
    this.#events.restarted();
    for (const fighter of this.#fighters.values()) {
      fighter.berth = null;
      fighter.spawnPoint = BASE_POINT;
    }
    this.#lineUp();
  }

  /** Brings everybody to where their team starts. */
  #lineUp(): void {
    for (const fighter of this.#fighters.values()) {
      // Nobody is in the way of anybody before they have been given a place.
      this.#vehicles.leave(fighter);
      fighter.die();
    }
    for (const fighter of this.#fighters.values()) {
      if (fighter.getsToChoose) {
        this.askFirst(fighter);
      } else {
        this.#respawn(fighter);
      }
    }
  }

  /** Runs one tick. */
  step(): void {
    this.#tick += 1;
    if (this.#scoreboard.advance(this.#tick)) {
      this.restart();
    }
    const { hulls } = this.#vehicles;
    const shots = Array.from(this.#fighters.values()).flatMap((fighter) => this.#act(fighter, hulls));
    const isHeard = (id: number): boolean => this.#fighters.get(id)?.commands.isSilent === false;
    for (const tank of this.#vehicles.garage.step(isHeard)) {
      this.#blowUp(tank);
    }
    const { downed, crashed } = this.#vehicles.hangar.step(isHeard, hulls);
    for (const plane of downed) {
      this.#countLost(plane, this.#fighters.get(plane.pilotId ?? -1));
    }
    for (const plane of crashed) {
      this.#crash(plane);
    }
    this.#breakThrough();
    this.#crush();
    for (const fighter of this.#fighters.values()) {
      if (fighter.recover()) {
        this.#respawn(fighter);
      }
    }
    this.#foes?.step();
    this.#holdZones();
    this.#holdStrongholds();
    this.#kick();
    const soldiers = this.#combatants();
    const foes = this.#foes?.targets ?? [];
    this.#fieldWork.step(
      this.#tick,
      { fighters: this.fighters, soldiers, foes },
      { ...this.#fire, hasFriendlyFire: this.hasFriendlyFire },
    );
    const combatants = [...soldiers, ...foes];
    const { hasFriendlyFire } = this;
    const ball = this.football?.ball?.place ?? null;
    const moment = { tick: this.#tick, combatants, ...this.vehicles, ball, hasFriendlyFire };
    this.#settle(this.#projectiles.step(moment));
    for (const shot of shots) {
      this.#shoot(shot);
    }
  }

  /** Lets the bomb roll, and does what follows from that. */
  #kick(): void {
    if (this.#football === null) {
      return;
    }
    for (const fighter of this.#fighters.values()) {
      if (fighter.isAlive && fighter.berth === null) {
        // Somebody stood wherever they could have come.
        this.#mount(fighter);
      }
    }
    const event = this.#football.step({
      tick: this.#tick,
      hulls: this.#vehicles.hulls,
      driverOf: (tankId) => this.#driverOf(tankId),
      progress: this.#scoreboard.progress(this.#tick),
      isOver: this.standings.isOver,
    });
    switch (event?.kind) {
      case FootballEventKind.goal: {
        const { news, place, by } = event;
        this.#scoreboard.grant(news.team, 1);
        if (news.scorerId !== null && !news.isOwnGoal) {
          this.#scoreboard.credit(news.scorerId, GOAL_POINTS);
        }
        this.#events.scored(news);
        this.#goOff(place, by);
        break;
      }
      case FootballEventKind.burst:
        this.#goOff(event.place, event.by);
        break;
      case FootballEventKind.kickOff:
        this.#lineUp();
        break;
      case undefined:
        break;
    }
  }

  /** The bomb does not care whose tanks are near. */
  #goOff(place: Position, by: Extract<FootballEvent, { place: Position }>["by"]): void {
    this.explodeFor({ id: by?.id ?? DEAD_OF_THE_NIGHT, team: null, tankId: null }, Weapon.dud, place);
  }

  #driverOf(tankId: number): Toucher | null {
    const driver = this.#fighters.get(this.#vehicles.garage.tankOf({ tankId }).crew[Seat.driver] ?? -1);
    return driver === undefined ? null : { id: driver.id, team: driver.team };
  }

  #holdZones(): void {
    if (this.#zones === null || this.standings.isOver) {
      return;
    }
    const { captors, earners } = this.#zones.step(this.fighters, this.#tick);
    for (const captor of captors) {
      this.#scoreboard.award(captor, CAPTURE_POINTS);
      this.#honours.tookZone(captor.id);
    }
    for (const team of earners) {
      this.#scoreboard.grant(team, 1);
    }
  }

  /** Whoever holds a stronghold gets its help, wherever they are. */
  #holdStrongholds(): void {
    if (this.standings.isOver) {
      return;
    }
    const before = this.#strongholds.states;
    const { captors, informed } = this.#strongholds.step(this.fighters, this.#tick);
    for (const { id } of captors) {
      this.#scoreboard.credit(id, STRONGHOLD_POINTS);
    }
    if (before !== this.#strongholds.states) {
      for (const fighter of this.#fighters.values()) {
        fighter.relyOn(this.#strongholds.heldBy(fighter.team));
      }
    }
    if (informed !== null) {
      const enemies = this.fighters.filter(({ isAlive, team }) => isAlive && team !== informed);
      this.#fieldWork.reveal(
        enemies.map(({ id }) => id),
        this.#tick,
      );
    }
  }

  /** Lets a player do what is due in this tick. */
  #act(fighter: Fighter, hulls: readonly Hull[]): Shot[] {
    const shots = fighter.commands.next().flatMap((command) => this.#play(fighter, command, hulls));
    if (fighter.commands.isSilent && fighter.berth === null) {
      // The body stops, but it does not hang in the air.
      const { body } = fighter.soldier;
      const input = idle(fighter.look, body);
      fighter.become(stepSoldier(this.#world, fighter.soldier, input, hulls).soldier, fighter.look);
      this.#land(fighter, body);
    }
    return shots;
  }

  #play(fighter: Fighter, command: SeenCommand, hulls: readonly Hull[]): Shot[] {
    const { input, seenTick } = command;
    if (this.#football === null) {
      this.#changePlaces(fighter, input);
    }
    const { body } = fighter.soldier;
    const { actor, fired, hasCrashed } = stepActor(this.#world, this.actorOf(fighter), input, hulls, this.#engine);
    fighter.become(actor.soldier, input);
    this.#land(fighter, body);
    if (actor.ride !== null) {
      if (actor.ride.seat === Seat.pilot && actor.ride.plane.isLost) {
        // Whoever shot at it has a share in it if it then loses its last wing.
        this.#giveUp(this.#vehicles.hangar.planeOf(actor.ride.planeId), fighter);
      }
      this.#vehicles.become(actor.ride);
      if (actor.ride.seat === Seat.driver) {
        // At once, as its driver has foreseen it: the next command may follow in the same tick.
        this.#breakThrough(actor.ride.tankId);
      }
    }
    if (hasCrashed && actor.ride?.seat === Seat.pilot) {
      this.#crash(this.#vehicles.hangar.planeOf(actor.ride.planeId));
      return [];
    }
    // A gunner is carried along by a tank that they see a little in the past.
    const { ride } = actor;
    const carrier = ride?.seat === Seat.gunner ? this.#tankSeen(ride.tankId, seenTick) : null;
    return fired.flatMap((weapon) => {
      if (this.#doByHand(fighter, weapon, hulls)) {
        return [];
      }
      const bullets = firedWith(weapon, fighter.id, actor, command, carrier);
      return [{ fighter, bullets, seenTick }];
    });
  }

  /** Whether that is something which is done on the spot. Whoever can do nothing with it there keeps it. */
  #doByHand(fighter: Fighter, weapon: Weapon, hulls: readonly Hull[]): boolean {
    if (!isHandiwork(weapon)) {
      return false;
    }
    const isDone = weapon === Weapon.sandbags ? this.#build(fighter, hulls) : this.#vehicles.mend(fighter);
    if (!isDone) {
      fighter.returnThrown();
    }
    return true;
  }

  /** Hurts whoever has just come down too hard. */
  #land(fighter: Fighter, before: PlayerState): void {
    const damage = fighter.health - healthAfterFall(before, fighter.soldier.body, fighter.health);
    if (damage > 0) {
      const { id, team, soldier } = fighter;
      const from = soldier.body.feet;
      const cause = { means: KillMeans.fall, weapon: null, part: null };
      this.injure({ shooter: { id, team, tankId: null }, from, victimId: id, damage, ...cause });
    }
  }

  #changePlaces(fighter: Fighter, input: PlayerInput): void {
    if (fighter.hasPressedUse(input)) {
      const { berth } = fighter;
      if (!this.#vehicles.enterOrLeave(fighter)) {
        this.#fieldWork.dropped.swap(fighter, this.#tick);
      } else if (berth?.seat === Seat.pilot && fighter.berth === null) {
        this.#giveUp(this.#vehicles.hangar.planeOf(berth.planeId), fighter);
      }
    } else if (fighter.wantsScuttling) {
      this.#vehicles.scuttle(fighter);
    } else if (input.slot === Slot.first || input.slot === Slot.second) {
      this.#vehicles.changeSeat(fighter, input.slot === Slot.first ? Seat.driver : Seat.gunner);
    }
  }

  /** False where there is no room for a wall. */
  #build(fighter: Fighter, hulls: readonly Hull[]): boolean {
    const bodies = this.fighters.filter(({ isAlive, berth }) => isAlive && berth === null);
    const feet = bodies.map(({ soldier }) => soldier.body.feet);
    const changes = this.#fieldWork.build(fighter, { bodies: feet, hulls });
    if (changes.length > 0) {
      this.#foes?.groundChanged(changes);
      this.#events.built(changes);
    }
    return changes.length > 0;
  }

  /** Takes away everything in a box, such as a door that opens. */
  clear(box: BlockBox): void {
    this.#change(solidIn(this.#world, box).map((place) => ({ place, material: Material.air })));
  }

  /** Puts everything up again that has been destroyed, but for what was in these boxes or would stand in somebody. */
  rebuild(cleared: readonly BlockBox[]): void {
    const bodies = Array.from(this.#fighters.values(), ({ soldier }) => soldier.body.feet);
    this.#change(
      this.#world.lostBlocks.filter(({ place }) => {
        return !(cleared.some((box) => isWithin(box, place)) || bodies.some((feet) => isAround(feet, place)));
      }),
    );
  }

  #change(blocks: readonly Block[]): void {
    for (const block of blocks) {
      this.#world.setBlock(block);
    }
    this.#vehicles.settle();
    this.#fieldWork.settle();
    this.#foes?.groundChanged(blocks);
    for (let told = 0; told < blocks.length; told += MOST_BLOCKS_AT_ONCE) {
      this.#events.built(blocks.slice(told, told + MOST_BLOCKS_AT_ONCE));
    }
  }

  #respawn(fighter: Fighter): void {
    const spawn = this.#spawnAt(fighter) ?? this.#spawnFor(fighter.team);
    fighter.relyOn(this.#strongholds.heldBy(fighter.team));
    fighter.respawn(spawn);
    this.#foes?.equip(fighter);
    const yaw = (this.#football === null ? this.#vehicles.arrive(fighter) : this.#mount(fighter)) ?? spawn.yaw;
    this.#events.respawned(fighter.id, { ...spawn, yaw });
  }

  /** Puts somebody into a tank for football, which there always is. Returns which way it looks. */
  #mount(fighter: Fighter): number | null {
    this.#vehicles.garage.fetchBack(fighter.team);
    fighter.arrival = FOOTBALL_TANK;
    return this.#vehicles.arrive(fighter);
  }

  /** Lets somebody who has just lost their tank come back as soon as it is usual in football. */
  #substitute(fighter: Fighter): void {
    if (this.#football !== null) {
      fighter.wait(SUBSTITUTION_TICKS);
    }
  }

  #tankSeen(tankId: number, seenTick: number): Aimed {
    return this.#projectiles.tankSeen(tankId, seenTick) ?? this.#vehicles.garage.tankOf({ tankId }).pose;
  }

  /** Everyone is told of a shot only once, however many pellets leave the muzzle. */
  #shoot({ fighter: { id, team, berth }, bullets, seenTick }: Shot): void {
    const [first] = bullets;
    if (first === undefined) {
      return;
    }
    const { weapon, position, velocity } = first;
    const speed = Math.hypot(...velocity);
    this.#events.fired({ tick: this.#tick, shooterId: id, weapon, from: position, ...lookAlong(velocity), speed });
    const shooter = { id, team, tankId: isInTank(berth) ? berth.tankId : null };
    this.#settle(together(bullets.map((bullet) => this.#projectiles.fire(shooter, bullet, seenTick))));
  }

  #settle({ injuries, dents, holes, scraps, bursts }: Harm): void {
    for (const injury of injuries) {
      this.injure(injury);
    }
    for (const dent of dents) {
      // Shells are for the bomb, and only that is for the tanks.
      if (this.#football === null || dent.weapon === Weapon.dud) {
        this.#dent(dent);
      }
    }
    for (const hole of holes) {
      this.#pierce(hole);
    }
    for (const scrap of scraps) {
      this.#scrap(scrap);
    }
    for (const burst of bursts) {
      this.#end(burst);
    }
  }

  /** Breaks blocks, after the walls that still stood have saved whoever was behind them. */
  #end({ shooter, weapon, place: exact }: Burst): void {
    const { blast } = ARSENAL[weapon];
    const place = asSentPlace(exact);
    const news = { tick: this.#tick, shooterId: Math.min(shooter.id, DEAD_OF_THE_NIGHT), weapon, place };
    if (blast !== null) {
      this.#football?.feel(place, blast, this.#toucherOf(shooter), this.#tick);
      const breach = shatter(this.#world, place, blast.power);
      this.#vehicles.settle();
      this.#fieldWork.settle();
      this.#foes?.groundChanged([...breach.broken, ...breach.fallen]);
      this.#events.burst(news, breach);
      // A night has fires of its own, which burn the dead as well.
      if (weapon === Weapon.molotov && this.#foes === null) {
        this.#fieldWork.ignite(shooter, place, this.#tick);
      }
    } else if (this.#fieldWork.land(shooter, weapon, place, this.#tick)) {
      this.#events.burst(news, NOTHING_BROKEN);
    }
    this.#foes?.landed({ shooter, weapon, place });
  }

  #toucherOf({ id, team }: Shooter): Toucher | null {
    return team === null ? null : { id, team };
  }

  /** Hurts someone, whoever or whatever has done it. */
  injure(injury: Injury): void {
    const { shooter, from, victimId, damage, means, weapon, isFromBehind } = injury;
    if (victimId >= FIRST_FOE_ID) {
      this.#injureFoe(injury);
      return;
    }
    const victim = this.#fighters.get(victimId);
    // Whoever has just died or left is still there in the moment that the shooter saw.
    if (victim?.isAlive !== true || this.standings.isOver || this.#foes?.areAllSafe === true) {
      return;
    }
    if (victim.isDown || (damage >= victim.health && this.#foes?.saves(victim) === true)) {
      this.#events.hurt(victimId, from);
      return;
    }
    const isKill = victim.suffer(damage, means !== KillMeans.fall);
    if (shooter.id !== victimId && shooter.id < FIRST_FOE_ID) {
      const part = means === KillMeans.headshot ? HitPart.head : HitPart.body;
      this.#events.hit(shooter.id, { part, isKill });
    }
    this.#events.hurt(victimId, from);
    if (isKill) {
      this.#bury(victim, { killerId: Math.min(shooter.id, DEAD_OF_THE_NIGHT), victimId, means, weapon }, isFromBehind);
    }
  }

  #injureFoe(injury: Injury): void {
    const news = this.standings.isOver ? null : (this.#foes?.injured(injury) ?? null);
    if (news !== null) {
      this.#events.hit(injury.shooter.id, news);
      if (news.isKill) {
        this.#scoreboard.slay(injury.shooter.id);
      }
    }
  }

  /** Someone who is down has not been helped in time. */
  giveUp(victim: Fighter): void {
    victim.die();
    const news = { killerId: DEAD_OF_THE_NIGHT, victimId: victim.id, means: KillMeans.mauled, weapon: null };
    this.#bury(victim, news);
  }

  #dent({ shooter, weapon, from, tankId, damage, strike }: Dent): void {
    const tank = this.#vehicles.garage.tankOf({ tankId });
    if (!tank.isWhole || this.standings.isOver) {
      return;
    }
    const isKill = tank.suffer(damage);
    this.#events.hit(shooter.id, { part: HitPart.armour, isKill });
    if (strike !== null) {
      const { kind, make } = tank.site;
      tank.fail(faultsFrom(strike.organs));
      this.#events.struck(shooter.id, { ...strike, tank: { kind, make }, weapon, health: tank.pose.health });
    }
    for (const { id } of this.#crewOf(tank)) {
      this.#events.hurt(id, from);
    }
    if (isKill) {
      this.#events.wrecked({ killerId: shooter.id, vehicleId: tankId, vehicle: tankModel(tank.site), weapon });
      const crew = this.#crewOf(tank);
      const { id, team } = shooter;
      if (crew.length > 0 && team !== null) {
        this.#scoreboard.award({ id, team }, WRECK_POINTS.tank);
        this.#praise(id, crew[0], (killer) => {
          this.#honours.wreckedTank({ killer, weapon }, strike?.organs ?? []);
        });
      }
      for (const victim of crew) {
        victim.die();
        this.#bury(victim, { killerId: shooter.id, victimId: victim.id, means: KillMeans.blast, weapon });
      }
    }
  }

  /** Nobody can stay at a gun that is broken. */
  #scrap({ shooter, gunId, damage }: Scrap): void {
    const { isBroken, gunnerId } = this.#vehicles.scrap(gunId, damage);
    if (isBroken && shooter.id < FIRST_FOE_ID) {
      this.#events.hit(shooter.id, { part: HitPart.armour, isKill: true });
    }
    const gunner = this.#fighters.get(gunnerId ?? -1);
    if (gunner !== undefined) {
      this.#vehicles.leave(gunner);
    }
  }

  #pierce({ shooter, weapon, planeId, part, damage, pilotDamage }: Hole): void {
    const plane = this.#vehicles.hangar.planeOf(planeId);
    if (this.standings.isOver) {
      return;
    }
    const pilot = this.#fighters.get(plane.pilotId ?? -1);
    const from = this.#placeOf(shooter.id) ?? plane.state.place;
    const wound = { shooter, weapon, from, damage: pilotDamage, means: KillMeans.shot, part: null };
    if (!plane.isWhole) {
      // Nothing more can happen to it, but its pilot may still jump.
      this.#hitPilot(pilot, wound);
      return;
    }
    const { isShotDown, isTornApart } = plane.suffer({ damage, part }, { shooterId: shooter.id, weapon });
    this.#events.hit(shooter.id, { part: HitPart.armour, isKill: isShotDown });
    if (pilot !== undefined) {
      this.#events.hurt(pilot.id, from);
    }
    if (isShotDown) {
      this.#events.wrecked({ killerId: shooter.id, vehicleId: planeId, vehicle: planeModel(plane.site), weapon });
      this.#awardPlane(shooter.id, pilot, weapon);
    }
    if (isTornApart) {
      this.#lose(pilot, { killerId: shooter.id, means: KillMeans.downed, weapon });
    } else {
      this.#hitPilot(pilot, wound);
      if (pilot?.isAlive === false) {
        this.#giveUp(plane, pilot);
      }
    }
  }

  /** What gets into the cockpit, if it does. */
  #hitPilot(pilot: Fighter | undefined, wound: Omit<Injury, "victimId">): void {
    if (pilot !== undefined && wound.damage > 0) {
      this.injure({ ...wound, victimId: pilot.id });
    }
  }

  /** Whoever made a pilot jump, or has shot them at the stick, has shot them down. */
  #giveUp(plane: Plane, pilot: Fighter): void {
    if (plane.isWhole && plane.lastHit !== null) {
      plane.giveUp();
      this.#countLost(plane, pilot);
    }
  }

  /** Whoever is to blame for the end of an aircraft gets it. */
  #countLost({ lastHit, id, site }: Plane, pilot: Fighter | undefined): void {
    if (lastHit !== null) {
      const { shooterId: killerId, weapon } = lastHit;
      this.#events.wrecked({ killerId, vehicleId: id, vehicle: planeModel(site), weapon });
      this.#awardPlane(killerId, pilot, weapon);
    }
  }

  /** The charge in a tank goes off that its crew has left. */
  #blowUp(tank: Tank): void {
    const setter = this.#fighters.get(tank.blownUpBy ?? -1);
    const { health } = tank.traits;
    tank.suffer(health);
    if (setter !== undefined) {
      const [x, y, z] = tank.state.place;
      const weapon = Weapon.charge;
      this.#events.wrecked({ killerId: setter.id, vehicleId: tank.id, vehicle: tankModel(tank.site), weapon });
      this.#explode(setter, weapon, [x, y + 1, z]);
    }
  }

  #explode({ id, team }: Fighter, weapon: Weapon, place: Position): void {
    this.explodeFor({ id, team, tankId: null }, weapon, place);
  }

  /** Lets something burst there that is nobody's shot. */
  explodeFor(shooter: Shooter, weapon: Weapon, place: Position): void {
    this.#settle(this.#projectiles.explode(shooter, weapon, place));
  }

  /** One who is no fighter fires. */
  fireFor(shooter: Shooter, bullet: Bullet): void {
    const { weapon, position: from, velocity } = bullet;
    const look = lookAlong(velocity);
    const speed = Math.hypot(...velocity);
    this.#events.fired({ tick: this.#tick, shooterId: DEAD_OF_THE_NIGHT, weapon, from, ...look, speed });
    this.#settle(this.#projectiles.fire(shooter, bullet, this.#tick));
  }

  /**
   * An aircraft hits something. Whoever has just shot at it gets it. One that was flown into its target
   * takes everything around with it.
   */
  #crash(plane: Plane): void {
    const { pilotId, isWhole, lastHit } = plane;
    if (!plane.isThere) {
      return;
    }
    const pilot = this.#fighters.get(pilotId ?? -1);
    plane.end();
    if (pilot !== undefined && isWhole) {
      this.#explode(pilot, Weapon.ram, engineOf(plane));
    }
    if (lastHit === null) {
      this.#lose(pilot, { killerId: pilotId ?? -1, means: KillMeans.crash, weapon: null });
      return;
    }
    const { shooterId: killerId, weapon } = lastHit;
    if (isWhole) {
      this.#countLost(plane, pilot);
    }
    this.#lose(pilot, { killerId, means: KillMeans.downed, weapon });
  }

  #awardPlane(shooterId: number, pilot: Fighter | undefined, weapon: Weapon): void {
    const shooter = this.#fighters.get(shooterId);
    if (shooter !== undefined && pilot !== undefined) {
      this.#scoreboard.award(shooter, WRECK_POINTS.plane);
      this.#praise(shooterId, pilot, (killer) => {
        this.#honours.shotDown({ killer, weapon });
      });
    }
  }

  /** Lets somebody be praised for what they have done to an enemy. At night nobody counts medals. */
  #praise(killerId: number, victim: Fighter | undefined, praise: (killer: Fighter) => void): void {
    const killer = this.#fighters.get(killerId);
    const isBattle = this.#foes === null && this.#football === null;
    if (isBattle && killer !== undefined && victim !== undefined && killer.team !== victim.team) {
      praise(killer);
    }
  }

  /** Whoever is still in an aircraft at its end dies with it. */
  #lose(pilot: Fighter | undefined, news: Omit<KillNews, "victimId">): void {
    if (pilot !== undefined) {
      pilot.die();
      this.#bury(pilot, { ...news, victimId: pilot.id });
    }
  }

  #placeOf(playerId: number): Position | null {
    const fighter = this.#fighters.get(playerId);
    return fighter === undefined ? null : this.#vehicles.feetOf(fighter);
  }

  /** Lets tanks drive through walls, or only this one. */
  #breakThrough(tankId: number | null = null): void {
    for (const { tank, blocks } of this.#vehicles.garage.breaking(tankId)) {
      const breach = takeOut(this.#world, blocks);
      this.#vehicles.settle();
      this.#fieldWork.settle();
      this.#foes?.groundChanged([...breach.broken, ...breach.fallen]);
      const places = blocks.map(({ place }) => place);
      this.#events.crushed({ tick: this.#tick, tankId: tank.id, places }, breach);
      const driverId = tank.crew[Seat.driver];
      if (driverId !== null && this.#foes === null) {
        this.#honours.broke(driverId, blocks.length);
      }
    }
  }

  /** Lets tanks run over the enemies in front of them. */
  #crush(): void {
    if (this.standings.isOver) {
      return;
    }
    for (const victim of this.#fighters.values()) {
      const tank =
        victim.isAlive && victim.berth === null ? this.#vehicles.garage.crushing(victim.soldier.body.feet) : null;
      const driver = this.#fighters.get(tank?.crew[Seat.driver] ?? -1);
      if (driver !== undefined && (this.hasFriendlyFire || driver.team !== victim.team)) {
        victim.die();
        this.#events.hit(driver.id, { part: HitPart.body, isKill: true });
        this.#bury(victim, { killerId: driver.id, victimId: victim.id, means: KillMeans.crush, weapon: null });
      }
    }
  }

  /** What follows a death. */
  #bury(victim: Fighter, news: KillNews, isFromBehind = false): void {
    this.#events.killed(news);
    this.#remark(victim, news, isFromBehind);
    this.#leaveWeapon(victim);
    this.#vehicles.leave(victim);
    this.#substitute(victim);
    this.#fieldWork.forget(victim.id);
    this.#scoreboard.kill(this.#fighters.get(news.killerId), victim);
  }

  /** What burns in a vehicle is lost. In a night everybody buys their weapons. */
  #leaveWeapon(victim: Fighter): void {
    const { berth, soldier, look } = victim;
    if (this.#foes === null && (berth === null || berth.seat === Seat.gun)) {
      this.#fieldWork.leave(dropped(soldier), { place: this.#vehicles.feetOf(victim), yaw: look.yaw }, this.#tick);
    }
  }

  /** Remembers a death, and what was remarkable about it. */
  #remark(victim: Fighter, { killerId, means, weapon }: KillNews, isFromBehind: boolean): void {
    const place = this.#vehicles.feetOf(victim);
    this.#praise(killerId, victim, (killer) => {
      const { berth } = killer;
      const from = this.#vehicles.feetOf(killer);
      this.#honours.killed({
        killer,
        victim,
        tick: this.#tick,
        means,
        weapon,
        metres: Math.hypot(place[0] - from[0], place[1] - from[1], place[2] - from[2]),
        victimBerth: victim.berth,
        isFromBehind,
        tankMake: isInTank(berth) ? this.#vehicles.garage.tankOf(berth).site.make : null,
        isInZone: this.#zones?.covers(place) === true,
      });
    });
    this.#honours.died(victim.id, killerId === victim.id ? null : killerId);
  }

  #crewOf({ crew }: Tank): Fighter[] {
    return Object.values(crew).flatMap((id) => this.#fighters.get(id ?? -1) ?? []);
  }

  /** Where the soles of somebody are, which may be under water. */
  #bodyOf(fighter: Fighter): Position {
    return fighter.berth === null ? fighter.pose.feet : this.#vehicles.feetOf(fighter);
  }

  /** Everyone alive but those who are shut in. */
  #combatants(): Combatant[] {
    return Array.from(this.#fighters.values()).flatMap((fighter) => {
      const { id, team, isAlive, berth, pose } = fighter;
      const isInTheOpen = berth === null || this.#vehicles.isInTheOpen(berth);
      // Whoever looks out of a hatch can be shot, but no blast reaches the rest of them.
      if (!isAlive || (!isInTheOpen && berth.seat !== Seat.gunner)) {
        return [];
      }
      const { yaw, lean } = pose;
      const isOnFoot = berth === null;
      const stance = {
        isCrouched: isOnFoot && pose.isCrouched,
        isProne: isOnFoot && pose.isProne,
        isSwimming: isOnFoot && pose.isSwimming,
      };
      return [{ id, team, feet: this.#bodyOf(fighter), yaw, lean, ...stance, isSheltered: !isInTheOpen }];
    });
  }

  #spawnFor(team: Team): Spawn {
    return this.#spawns.next(team, this.#placesOf(team, true), this.#placesOf(team, false));
  }

  /** Where somebody wants to come back ahead of their base. Null for the base, from where all vehicles come. */
  #spawnAt({ team, arrival, spawnPoint }: Fighter): Spawn | null {
    if (spawnPoint === BASE_POINT || arrival !== null || !this.openPoints(team).includes(spawnPoint)) {
      return null;
    }
    const { map } = this.#stage;
    const [friends, enemies] = [this.#placesOf(team, true), this.#placesOf(team, false)];
    const flag = flagOfPoint(map, spawnPoint);
    if (flag !== null) {
      return this.#spawns.beside(flag, friends, enemies);
    }
    const front = frontOf(map, this, team);
    return front === null ? null : this.#spawns.atFront(front, friends, enemies);
  }

  /** Where everybody of a team is who lives, or everybody else. */
  #placesOf(team: Team, areFriends: boolean): Position[] {
    return this.fighters
      .filter((fighter) => fighter.isAlive && (fighter.team === team) === areFriends)
      .map((fighter) => this.#vehicles.feetOf(fighter));
  }
}

/** The same one again. */
function repaired(stage: Stage): Stage {
  stage.world.repair();
  return stage;
}

function solidIn(world: VoxelWorld, { from, to }: BlockBox): Block["place"][] {
  const places: Block["place"][] = [];
  for (let x = from[0]; x < to[0]; x += 1) {
    for (let y = from[1]; y < to[1]; y += 1) {
      for (let z = from[2]; z < to[2]; z += 1) {
        if (world.isSolidAt(x, y, z)) {
          places.push([x, y, z]);
        }
      }
    }
  }
  return places;
}

const NOTHING_BROKEN: Breach = { broken: [], fallen: [] };

function isInTank(berth: Berth | null): berth is TankBerth {
  return berth?.seat === Seat.driver || berth?.seat === Seat.gunner;
}

/** Where an aircraft goes off that is flown into something: nearer to its nose, which touches first, than to its middle. */
function engineOf({ state: { place, yaw, pitch } }: Plane): Position {
  const [[x, y, z], ahead] = [place, directionOf(yaw, pitch)];
  return [x + ahead[0] * ENGINE_METRES, y + ahead[1] * ENGINE_METRES, z + ahead[2] * ENGINE_METRES];
}

function isWithin({ from, to }: BlockBox, place: BlockPlace): boolean {
  return place.every((at, axis) => at >= (from[axis] ?? 0) && at < (to[axis] ?? 0));
}

/** Whether a block would stand in somebody, or so near that they could not get away. */
function isAround([x, y, z]: Position, place: BlockPlace): boolean {
  const [awayX = 0, up = 0, awayZ = 0] = place.map((at) => (at + 0.5) * BLOCK_METRES);
  const isBeside = Math.abs(awayX - x) < ELBOW_ROOM.aside && Math.abs(awayZ - z) < ELBOW_ROOM.aside;
  return isBeside && up > y - ELBOW_ROOM.below && up < y + ELBOW_ROOM.above;
}
