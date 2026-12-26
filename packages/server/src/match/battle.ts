import { type Bullet, firedBullet } from "@rookmarch/shared/combat/bullet";
import { FULL_HEALTH, idle, stepSoldier } from "@rookmarch/shared/combat/soldier";
import { lookAlong } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { Hull } from "@rookmarch/shared/movement/hulls";
import { type PlayerInput, Slot } from "@rookmarch/shared/movement/player";
import type { PlayerPose, TankPose } from "@rookmarch/shared/protocol/poses";
import {
  type HitNews,
  HitPart,
  KillMeans,
  type KillNews,
  type ShotNews,
  type WreckNews,
} from "@rookmarch/shared/protocol/server-message";
import { Team } from "@rookmarch/shared/team";
import { type Actor, stepActor } from "@rookmarch/shared/vehicles/actor";
import { Seat } from "@rookmarch/shared/vehicles/tank";
import { firedByGunner, firedShell } from "@rookmarch/shared/vehicles/tank-fire";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { SeenCommand } from "./command-queue.ts";
import { Fighter } from "./fighter.ts";
import { Garage } from "./garage.ts";
import { type Combatant, type Dent, type Harm, type Injury, Projectiles } from "./projectiles.ts";
import { type Spawn, Spawns } from "./spawns.ts";
import type { Tank } from "./tank.ts";

/** What happens in a battle, for those it concerns. */
export type BattleEvents = {
  fired: (shot: ShotNews) => void;
  hit: (shooterId: number, news: HitNews) => void;
  hurt: (victimId: number, from: Position) => void;
  killed: (news: KillNews) => void;
  wrecked: (news: WreckNews) => void;
  respawned: (playerId: number, spawn: Spawn) => void;
};

/** `seenTick` is the tick at which the shooter saw the others. */
type Shot = { fighter: Fighter; bullet: Bullet; seenTick: number };

/** The rules of the fight between two teams. */
export class Battle {
  readonly #world: VoxelWorld;
  readonly #events: BattleEvents;
  readonly #spawns: Spawns;
  readonly #garage: Garage;
  readonly #projectiles: Projectiles;
  readonly #fighters = new Map<number, Fighter>();
  #tick = 0;

  constructor(world: VoxelWorld, events: BattleEvents) {
    this.#world = world;
    this.#events = events;
    this.#spawns = new Spawns(world);
    this.#garage = new Garage(world);
    this.#projectiles = new Projectiles(world);
  }

  get tick(): number {
    return this.#tick;
  }

  get poses(): PlayerPose[] {
    return Array.from(this.#fighters.values(), (fighter) => ({ ...fighter.pose, feet: this.#garage.feetOf(fighter) }));
  }

  get tanks(): TankPose[] {
    return this.#garage.poses;
  }

  /** Everything that a player predicts. */
  actorOf(fighter: Fighter): Actor {
    return { soldier: fighter.soldier, ride: this.#garage.rideOf(fighter) };
  }

  /** Puts a player into the smaller team. */
  enlist(id: number): { fighter: Fighter; spawn: Spawn } {
    const team = this.#sizeOf(Team.allies) <= this.#sizeOf(Team.axis) ? Team.allies : Team.axis;
    const spawn = this.#spawnFor(team);
    const fighter = new Fighter(id, team, spawn);
    this.#fighters.set(id, fighter);
    return { fighter, spawn };
  }

  discharge(fighter: Fighter): void {
    this.#garage.leave(fighter);
    this.#fighters.delete(fighter.id);
  }

  /** Runs one tick. */
  step(): void {
    this.#tick += 1;
    const { hulls } = this.#garage;
    const shots = Array.from(this.#fighters.values()).flatMap((fighter) => this.#act(fighter, hulls));
    this.#garage.step((driverId) => this.#fighters.get(driverId)?.commands.isSilent === false);
    this.#crush();
    for (const fighter of this.#fighters.values()) {
      if (fighter.recover()) {
        const spawn = this.#spawnFor(fighter.team);
        fighter.respawn(spawn);
        this.#events.respawned(fighter.id, spawn);
      }
    }
    const moment = { tick: this.#tick, combatants: this.#combatants(), tanks: this.tanks };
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
    const { actor, hasFired } = stepActor(this.#world, this.actorOf(fighter), input, hulls);
    fighter.become(actor.soldier, input);
    if (actor.ride !== null) {
      this.#garage.tankOf(actor.ride).become(actor.ride);
    }
    return hasFired ? [{ fighter, bullet: this.#bulletOf(fighter, actor, command), seenTick }] : [];
  }

  #changePlaces(fighter: Fighter, input: PlayerInput): void {
    if (fighter.hasPressedUse(input)) {
      this.#garage.enterOrLeave(fighter);
    } else if (input.slot !== Slot.none) {
      this.#garage.changeSeat(fighter, input.slot === Slot.first ? Seat.driver : Seat.gunner);
    }
  }

  #bulletOf({ id }: Fighter, { soldier, ride }: Actor, command: SeenCommand): Bullet {
    if (ride === null) {
      return firedBullet(id, soldier, command);
    }
    switch (ride.seat) {
      case Seat.driver:
        return firedShell(ride.tank);
      case Seat.gunner: {
        // The gunner is carried along by a tank that they see a little in the past.
        const seen = this.#projectiles.tankSeen(ride.tankId, command.seenTick);
        return firedByGunner(id, seen ?? this.#garage.tankOf(ride).pose, command);
      }
    }
  }

  #fire({ fighter: { id, team, berth }, bullet, seenTick }: Shot): void {
    const { weapon, position, velocity } = bullet;
    this.#events.fired({ tick: this.#tick, shooterId: id, weapon, from: position, ...lookAlong(velocity) });
    this.#settle(this.#projectiles.fire({ id, team, tankId: berth?.tankId ?? null }, bullet, seenTick));
  }

  #settle({ injuries, dents }: Harm): void {
    for (const injury of injuries) {
      this.#injure(injury);
    }
    for (const dent of dents) {
      this.#dent(dent);
    }
  }

  #injure({ shooter, from, victimId, damage, means }: Injury): void {
    const victim = this.#fighters.get(victimId);
    // Whoever has just died or left is still there in the moment that the shooter saw.
    if (victim?.isAlive !== true) {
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
    const tank = this.#garage.tankOf({ tankId });
    if (!tank.isWhole) {
      return;
    }
    const isKill = tank.suffer(damage);
    this.#events.hit(shooter.id, { part: HitPart.armour, isKill });
    for (const { id } of this.#crewOf(tank)) {
      this.#events.hurt(id, from);
    }
    if (isKill) {
      this.#events.wrecked({ killerId: shooter.id, tankId });
      for (const victim of this.#crewOf(tank)) {
        victim.suffer(FULL_HEALTH);
        this.#bury(victim, { killerId: shooter.id, victimId: victim.id, means: KillMeans.blast });
      }
    }
  }

  /** Lets tanks run over the enemies in front of them. */
  #crush(): void {
    for (const victim of this.#fighters.values()) {
      const tank = victim.isAlive && victim.berth === null ? this.#garage.crushing(victim.soldier.body.feet) : null;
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
    this.#garage.leave(victim);
    this.#events.killed(news);
  }

  #crewOf({ crew }: Tank): Fighter[] {
    return Object.values(crew).flatMap((id) => this.#fighters.get(id ?? -1) ?? []);
  }

  /** Everyone alive but the drivers, who are inside their tanks. */
  #combatants(): Combatant[] {
    return Array.from(this.#fighters.values()).flatMap((fighter) => {
      const { id, team, isAlive, berth, pose } = fighter;
      if (!isAlive || berth?.seat === Seat.driver) {
        return [];
      }
      const isSheltered = berth !== null;
      const feet = this.#garage.feetOf(fighter);
      return [{ id, team, feet, yaw: pose.yaw, isCrouched: !isSheltered && pose.isCrouched, isSheltered }];
    });
  }

  #spawnFor(team: Team): Spawn {
    const placesOf = (isWanted: (fighter: Fighter) => boolean): Position[] =>
      Array.from(this.#fighters.values())
        .filter((fighter) => fighter.isAlive && isWanted(fighter))
        .map((fighter) => this.#garage.feetOf(fighter));
    return this.#spawns.safest(
      team,
      placesOf((fighter) => fighter.team === team),
      placesOf((fighter) => fighter.team !== team),
    );
  }

  #sizeOf(team: Team): number {
    return Array.from(this.#fighters.values()).filter((fighter) => fighter.team === team).length;
  }
}
