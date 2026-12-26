import { ARSENAL } from "@rookmarch/shared/combat/arsenal";
import type { Bullet } from "@rookmarch/shared/combat/bullet";
import { FULL_HEALTH, idle, type PrimaryWeapon, stepSoldier } from "@rookmarch/shared/combat/soldier";
import { type Breach, shatter } from "@rookmarch/shared/destruction/shatter";
import { lookAlong } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { Hull } from "@rookmarch/shared/movement/hulls";
import { type PlayerInput, Slot } from "@rookmarch/shared/movement/player";
import type { PlayerPose, VehiclePoses } from "@rookmarch/shared/protocol/poses";
import { asSentPlace } from "@rookmarch/shared/protocol/quantities";
import {
  type BurstNews,
  type HitNews,
  HitPart,
  KillMeans,
  type KillNews,
  type ShotNews,
  type WreckNews,
} from "@rookmarch/shared/protocol/server-message";
import { type Standings, WRECK_POINTS } from "@rookmarch/shared/standings";
import type { Team } from "@rookmarch/shared/team";
import { type Actor, stepActor } from "@rookmarch/shared/vehicles/actor";
import { type Berth, Seat, type TankBerth, VehicleKind } from "@rookmarch/shared/vehicles/seats";
import type { Aimed } from "@rookmarch/shared/vehicles/turret";
import { firedWith } from "@rookmarch/shared/vehicles/vehicle-fire";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { SeenCommand } from "./command-queue.ts";
import { Fighter } from "./fighter.ts";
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
} from "./projectiles.ts";
import { Scoreboard } from "./scoreboard.ts";
import { type Spawn, Spawns } from "./spawns.ts";
import type { Tank } from "./tank.ts";

/** What happens in a battle, for those it concerns. */
export type BattleEvents = {
  fired: (shot: ShotNews) => void;
  hit: (shooterId: number, news: HitNews) => void;
  hurt: (victimId: number, from: Position) => void;
  killed: (news: KillNews) => void;
  wrecked: (news: WreckNews) => void;
  /** Called once the world has broken there. */
  burst: (news: BurstNews, breach: Breach) => void;
  respawned: (playerId: number, spawn: Spawn) => void;
  /** The next match begins, with everyone at their base and the world whole again. */
  restarted: () => void;
};

/** `seenTick` is the tick at which the shooter saw the others. */
type Shot = { fighter: Fighter; bullet: Bullet; seenTick: number };

/** The rules of the fight between two teams, one match after the other. */
export class Battle {
  readonly #world: VoxelWorld;
  readonly #events: BattleEvents;
  readonly #spawns: Spawns;
  #vehicles: MotorPool;
  #projectiles: Projectiles;
  readonly #scoreboard = new Scoreboard();
  readonly #fighters = new Map<number, Fighter>();
  #tick = 0;

  constructor(world: VoxelWorld, events: BattleEvents) {
    this.#world = world;
    this.#events = events;
    this.#spawns = new Spawns(world);
    this.#vehicles = new MotorPool(world);
    this.#projectiles = new Projectiles(world);
  }

  get tick(): number {
    return this.#tick;
  }

  get standings(): Standings {
    return this.#scoreboard.standings;
  }

  get fighters(): Fighter[] {
    return Array.from(this.#fighters.values());
  }

  get poses(): PlayerPose[] {
    return Array.from(this.#fighters.values(), (fighter) => ({
      ...fighter.pose,
      feet: this.#vehicles.feetOf(fighter),
    }));
  }

  get vehicles(): VehiclePoses {
    return this.#vehicles.poses;
  }

  /** Everything that a player predicts. */
  actorOf(fighter: Fighter): Actor {
    return { soldier: fighter.soldier, ride: this.#vehicles.rideOf(fighter) };
  }

  enlist(id: number, team: Team, primary: PrimaryWeapon): { fighter: Fighter; spawn: Spawn } {
    const spawn = this.#spawnFor(team);
    const fighter = new Fighter(id, team, primary, spawn);
    this.#fighters.set(id, fighter);
    this.#scoreboard.add(id);
    return { fighter, spawn };
  }

  discharge(fighter: Fighter): void {
    this.#vehicles.leave(fighter);
    this.#fighters.delete(fighter.id);
    this.#scoreboard.remove(fighter.id);
  }

  /** Begins the next match at once. */
  restart(): void {
    this.#world.repair();
    this.#vehicles = new MotorPool(this.#world);
    this.#projectiles = new Projectiles(this.#world);
    this.#scoreboard.restart(this.#tick);
    this.#events.restarted();
    for (const fighter of this.#fighters.values()) {
      fighter.berth = null;
      // Nobody is in the way of anybody before they have been given a place.
      fighter.suffer(FULL_HEALTH);
    }
    for (const fighter of this.#fighters.values()) {
      this.#respawn(fighter);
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
    const parked = hulls.filter(({ tankId }) => tankId === null);
    this.#vehicles.garage.step(isHeard, parked);
    for (const plane of this.#vehicles.hangar.step(isHeard)) {
      this.#crash(plane);
    }
    this.#crush();
    for (const fighter of this.#fighters.values()) {
      if (fighter.recover()) {
        this.#respawn(fighter);
      }
    }
    const moment = { tick: this.#tick, combatants: this.#combatants(), ...this.vehicles };
    this.#settle(this.#projectiles.step(moment));
    for (const shot of shots) {
      this.#fire(shot);
    }
  }

  /** Lets a player do what is due in this tick. */
  #act(fighter: Fighter, hulls: readonly Hull[]): Shot[] {
    const shots = fighter.commands.next().flatMap((command) => this.#play(fighter, command, hulls));
    if (fighter.commands.isSilent && fighter.berth === null) {
      // The body stops, but it does not hang in the air.
      const input = idle(fighter.look, fighter.soldier.body);
      fighter.become(stepSoldier(this.#world, fighter.soldier, input, hulls).soldier, fighter.look);
    }
    return shots;
  }

  #play(fighter: Fighter, command: SeenCommand, hulls: readonly Hull[]): Shot[] {
    const { input, seenTick } = command;
    this.#changePlaces(fighter, input);
    const { actor, fired, hasCrashed } = stepActor(this.#world, this.actorOf(fighter), input, hulls);
    fighter.become(actor.soldier, input);
    if (actor.ride !== null) {
      this.#vehicles.become(actor.ride);
    }
    if (hasCrashed && actor.ride?.seat === Seat.pilot) {
      this.#crash(this.#vehicles.hangar.planeOf(actor.ride.planeId));
      return [];
    }
    // A gunner is carried along by a tank that they see a little in the past.
    const { ride } = actor;
    const carrier = ride?.seat === Seat.gunner ? this.#tankSeen(ride.tankId, seenTick) : null;
    return fired.flatMap((weapon) => {
      const bullet = firedWith(weapon, fighter.id, actor, command, carrier);
      return bullet === null ? [] : [{ fighter, bullet, seenTick }];
    });
  }

  #changePlaces(fighter: Fighter, input: PlayerInput): void {
    if (fighter.hasPressedUse(input)) {
      this.#vehicles.enterOrLeave(fighter);
    } else if (input.slot !== Slot.none) {
      this.#vehicles.changeSeat(fighter, input.slot === Slot.first ? Seat.driver : Seat.gunner);
    }
  }

  #respawn(fighter: Fighter): void {
    const spawn = this.#spawnFor(fighter.team);
    fighter.respawn(spawn);
    this.#events.respawned(fighter.id, spawn);
  }

  #tankSeen(tankId: number, seenTick: number): Aimed {
    return this.#projectiles.tankSeen(tankId, seenTick) ?? this.#vehicles.garage.tankOf({ tankId }).pose;
  }

  #fire({ fighter: { id, team, berth }, bullet, seenTick }: Shot): void {
    const { weapon, position, velocity } = bullet;
    const speed = Math.hypot(...velocity);
    this.#events.fired({ tick: this.#tick, shooterId: id, weapon, from: position, ...lookAlong(velocity), speed });
    this.#settle(this.#projectiles.fire({ id, team, tankId: isInTank(berth) ? berth.tankId : null }, bullet, seenTick));
  }

  #settle({ injuries, dents, holes, bursts }: Harm): void {
    for (const injury of injuries) {
      this.#injure(injury);
    }
    for (const dent of dents) {
      this.#dent(dent);
    }
    for (const hole of holes) {
      this.#pierce(hole);
    }
    for (const burst of bursts) {
      this.#shatter(burst);
    }
  }

  /** Breaks blocks, after the walls that still stood have saved whoever was behind them. */
  #shatter({ shooter, weapon, place }: Burst): void {
    const { blast } = ARSENAL[weapon];
    if (blast !== null) {
      const sent = asSentPlace(place);
      const breach = shatter(this.#world, sent, blast.power);
      this.#vehicles.settle();
      this.#events.burst({ tick: this.#tick, shooterId: shooter.id, weapon, place: sent }, breach);
    }
  }

  #injure({ shooter, from, victimId, damage, means }: Injury): void {
    const victim = this.#fighters.get(victimId);
    // Whoever has just died or left is still there in the moment that the shooter saw.
    if (victim?.isAlive !== true || this.standings.isOver) {
      return;
    }
    const isKill = victim.suffer(damage);
    if (shooter.id !== victimId) {
      const part = means === KillMeans.headshot ? HitPart.head : HitPart.body;
      this.#events.hit(shooter.id, { part, isKill });
    }
    this.#events.hurt(victimId, from);
    if (isKill) {
      this.#bury(victim, { killerId: shooter.id, victimId, means });
    }
  }

  #dent({ shooter, from, tankId, damage }: Dent): void {
    const tank = this.#vehicles.garage.tankOf({ tankId });
    if (!tank.isWhole || this.standings.isOver) {
      return;
    }
    const isKill = tank.suffer(damage);
    this.#events.hit(shooter.id, { part: HitPart.armour, isKill });
    for (const { id } of this.#crewOf(tank)) {
      this.#events.hurt(id, from);
    }
    if (isKill) {
      this.#events.wrecked({ killerId: shooter.id, kind: VehicleKind.tank, vehicleId: tankId });
      const crew = this.#crewOf(tank);
      if (crew.length > 0) {
        this.#scoreboard.award(shooter, WRECK_POINTS.tank);
      }
      for (const victim of crew) {
        victim.suffer(FULL_HEALTH);
        this.#bury(victim, { killerId: shooter.id, victimId: victim.id, means: KillMeans.blast });
      }
    }
  }

  #pierce({ shooter, planeId, damage }: Hole): void {
    const plane = this.#vehicles.hangar.planeOf(planeId);
    if (!plane.isWhole || this.standings.isOver) {
      return;
    }
    const isKill = plane.suffer(damage, shooter.id);
    this.#events.hit(shooter.id, { part: HitPart.armour, isKill });
    const pilot = this.#fighters.get(plane.pilotId ?? -1);
    if (pilot !== undefined) {
      this.#events.hurt(pilot.id, this.#placeOf(shooter.id) ?? plane.state.place);
    }
    if (isKill) {
      this.#events.wrecked({ killerId: shooter.id, kind: VehicleKind.plane, vehicleId: planeId });
      this.#awardPlane(shooter.id, pilot);
      this.#lose(pilot, shooter.id, KillMeans.downed);
    }
  }

  /** An aircraft hits the ground. Whoever has just shot at it gets it. */
  #crash(plane: Plane): void {
    const { pilotId, isWhole, lastShooterId, id } = plane;
    const pilot = this.#fighters.get(pilotId ?? -1);
    plane.end();
    if (isWhole && lastShooterId !== null) {
      this.#events.wrecked({ killerId: lastShooterId, kind: VehicleKind.plane, vehicleId: id });
      this.#awardPlane(lastShooterId, pilot);
    }
    this.#lose(pilot, lastShooterId ?? pilotId ?? -1, lastShooterId === null ? KillMeans.crash : KillMeans.downed);
  }

  #awardPlane(shooterId: number, pilot: Fighter | undefined): void {
    const shooter = this.#fighters.get(shooterId);
    if (shooter !== undefined && pilot !== undefined) {
      this.#scoreboard.award(shooter, WRECK_POINTS.plane);
    }
  }

  /** The pilot of a lost aircraft dies with it. */
  #lose(pilot: Fighter | undefined, killerId: number, means: KillMeans): void {
    if (pilot !== undefined) {
      pilot.suffer(FULL_HEALTH);
      this.#bury(pilot, { killerId, victimId: pilot.id, means });
    }
  }

  #placeOf(playerId: number): Position | null {
    const fighter = this.#fighters.get(playerId);
    return fighter === undefined ? null : this.#vehicles.feetOf(fighter);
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
      if (driver !== undefined && driver.team !== victim.team) {
        victim.suffer(FULL_HEALTH);
        this.#events.hit(driver.id, { part: HitPart.body, isKill: true });
        this.#bury(victim, { killerId: driver.id, victimId: victim.id, means: KillMeans.crush });
      }
    }
  }

  /** What follows a death. */
  #bury(victim: Fighter, news: KillNews): void {
    this.#vehicles.leave(victim);
    this.#scoreboard.kill(this.#fighters.get(news.killerId), victim);
    this.#events.killed(news);
  }

  #crewOf({ crew }: Tank): Fighter[] {
    return Object.values(crew).flatMap((id) => this.#fighters.get(id ?? -1) ?? []);
  }

  /** Everyone alive but drivers and pilots, who are inside. */
  #combatants(): Combatant[] {
    return Array.from(this.#fighters.values()).flatMap((fighter) => {
      const { id, team, isAlive, berth, pose } = fighter;
      if (!isAlive || berth?.seat === Seat.driver || berth?.seat === Seat.pilot) {
        return [];
      }
      const isSheltered = berth?.seat === Seat.gunner;
      const feet = this.#vehicles.feetOf(fighter);
      return [{ id, team, feet, yaw: pose.yaw, isCrouched: berth === null && pose.isCrouched, isSheltered }];
    });
  }

  #spawnFor(team: Team): Spawn {
    const placesOf = (isWanted: (fighter: Fighter) => boolean): Position[] =>
      Array.from(this.#fighters.values())
        .filter((fighter) => fighter.isAlive && isWanted(fighter))
        .map((fighter) => this.#vehicles.feetOf(fighter));
    return this.#spawns.safest(
      team,
      placesOf((fighter) => fighter.team === team),
      placesOf((fighter) => fighter.team !== team),
    );
  }
}

function isInTank(berth: Berth | null): berth is TankBerth {
  return berth?.seat === Seat.driver || berth?.seat === Seat.gunner;
}
