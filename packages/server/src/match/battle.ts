import { headingOf } from "@rookmarch/shared/combat/bullet";
import { BodyPart } from "@rookmarch/shared/combat/hit-boxes";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { HitNews, KillNews, PlayerPose, ShotNews } from "@rookmarch/shared/protocol/server-message";
import { Team } from "@rookmarch/shared/team";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import { type BulletHit, Bullets, type Combatant } from "./bullets.ts";
import { Fighter } from "./fighter.ts";
import type { Shot } from "./pawn.ts";
import { type Spawn, Spawns } from "./spawns.ts";

/** What happens in a battle, for those it concerns. */
export type BattleEvents = {
  fired: (shot: ShotNews) => void;
  hit: (shooterId: number, news: HitNews) => void;
  hurt: (victimId: number, from: Position) => void;
  killed: (news: KillNews) => void;
  respawned: (playerId: number, spawn: Spawn) => void;
};

/** The rules of the fight between two teams. */
export class Battle {
  readonly #world: VoxelWorld;
  readonly #events: BattleEvents;
  readonly #spawns: Spawns;
  readonly #bullets: Bullets;
  readonly #fighters = new Map<number, Fighter>();
  #tick = 0;

  constructor(world: VoxelWorld, events: BattleEvents) {
    this.#world = world;
    this.#events = events;
    this.#spawns = new Spawns(world);
    this.#bullets = new Bullets(world);
  }

  get tick(): number {
    return this.#tick;
  }

  get poses(): PlayerPose[] {
    return Array.from(this.#fighters.values(), ({ pose }) => pose);
  }

  /** Puts a player into the smaller team. */
  enlist(id: number): { fighter: Fighter; spawn: Spawn } {
    const team = this.#sizeOf(Team.allies) <= this.#sizeOf(Team.axis) ? Team.allies : Team.axis;
    const spawn = this.#spawnFor(team);
    const fighter = new Fighter(id, team, spawn);
    this.#fighters.set(id, fighter);
    return { fighter, spawn };
  }

  discharge(id: number): void {
    this.#fighters.delete(id);
  }

  /** Runs one tick. */
  step(): void {
    this.#tick += 1;
    const shots: { fighter: Fighter; shot: Shot }[] = [];
    for (const fighter of this.#fighters.values()) {
      shots.push(...fighter.pawn.step(this.#world).map((shot) => ({ fighter, shot })));
      if (fighter.recover()) {
        const spawn = this.#spawnFor(fighter.team);
        fighter.respawn(spawn);
        this.#events.respawned(fighter.id, spawn);
      }
    }
    this.#settle(this.#bullets.step(this.#tick, this.#combatants()));
    for (const { fighter, shot } of shots) {
      this.#fire(fighter, shot);
    }
  }

  #fire({ id, team }: Fighter, { bullet, seenTick }: Shot): void {
    this.#events.fired({ tick: this.#tick, shooterId: id, from: bullet.position, ...headingOf(bullet) });
    this.#settle(this.#bullets.fire({ id, team }, bullet, seenTick));
  }

  #settle(hits: readonly BulletHit[]): void {
    for (const hit of hits) {
      const victim = this.#fighters.get(hit.victimId);
      // Whoever has just died or left is still there in the moment that the shooter saw.
      if (victim?.isAlive === true) {
        this.#strike(victim, hit);
      }
    }
  }

  #strike(victim: Fighter, hit: BulletHit): void {
    victim.suffer(hit);
    const [isHeadshot, isKill] = [hit.part === BodyPart.head, !victim.isAlive];
    this.#events.hit(hit.shooter.id, { isHeadshot, isKill });
    this.#events.hurt(victim.id, hit.firedFrom);
    if (isKill) {
      this.#events.killed({ killerId: hit.shooter.id, victimId: victim.id, isHeadshot });
    }
  }

  #combatants(): Combatant[] {
    return Array.from(this.#fighters.values()).flatMap(({ id, team, isAlive, pose }) =>
      isAlive ? [{ id, team, feet: pose.feet, yaw: pose.yaw, isCrouched: pose.isCrouched }] : [],
    );
  }

  #spawnFor(team: Team): Spawn {
    const placesOf = (isWanted: (fighter: Fighter) => boolean): Position[] =>
      Array.from(this.#fighters.values())
        .filter((fighter) => fighter.isAlive && isWanted(fighter))
        .map(({ pose }) => pose.feet);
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
