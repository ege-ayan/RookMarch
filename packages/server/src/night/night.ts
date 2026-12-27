import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { BodyPart } from "@rookmarch/shared/combat/hit-boxes";
import { FULL_HEALTH } from "@rookmarch/shared/combat/soldier";
import type { Area } from "@rookmarch/shared/maps/game-map";
import { BLEEDING_SECONDS, Fate, NightPhase, type NightState, type Survivor } from "@rookmarch/shared/night/night-state";
import { hasRation, Ration } from "@rookmarch/shared/night/rations";
import { blowDamage, commonHealth, DAWN_WAVE } from "@rookmarch/shared/night/waves";
import { FallMeans, type FallNews, type ZombiePose } from "@rookmarch/shared/protocol/night-messages";
import { type HitNews, HitPart, KillMeans } from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { Team } from "@rookmarch/shared/team";
import type { Block } from "@rookmarch/shared/world/voxel-world";

import type { Random } from "../bots/aim.ts";
import { type Battle, FIRST_FOE_ID, type Foes } from "../match/battle.ts";
import type { Fighter } from "../match/fighter.ts";
import type { Combatant, Injury } from "../match/projectiles.ts";
import { Director } from "./director.ts";
import { type Blow, Horde, type Prey } from "./horde.ts";
import { HordeGrid } from "./horde-grid.ts";
import type { Zombie } from "./zombie.ts";

const REST_TICKS = { first: TICKS_PER_SECOND * 12, between: TICKS_PER_SECOND * 25 } as const;
/** Those who are dead wait for the end of the wave, which nobody knows. */
const UNTIL_CALLED = 0xffff;

const HELP = { metres: 2.2, ticks: TICKS_PER_SECOND * 4, quickTicks: TICKS_PER_SECOND * 2, health: 60 } as const;

const PISTOLS: Readonly<Record<Team, typeof Weapon.colt | typeof Weapon.luger | typeof Weapon.tokarev>> = {
  [Team.allies]: Weapon.colt,
  [Team.axis]: Weapon.luger,
  [Team.comintern]: Weapon.tokarev,
};

/** How one of the people is doing in this night. */
type Person = {
  points: number;
  /** How often they went down in this wave. */
  falls: number;
  /** The tick at which they die if nobody helps them. */
  until: number;
  /** For how long someone has been helping them. */
  helpTicks: number;
};

export type NightEvents = { fell: (news: FallNews) => void };

/** One night after the other: waves of the dead, and what becomes of the people. */
export class Night implements Foes {
  readonly #battle: Battle;
  readonly #area: Area;
  readonly #events: NightEvents;
  readonly #random: Random;
  #grid: HordeGrid;
  #horde: Horde;
  #director: Director;
  readonly #people = new Map<number, Person>();
  #phase: NightPhase = NightPhase.rest;
  #wave = 1;
  #endsAt = 0;
  /** Null after every change, until somebody asks. */
  #state: NightState | null = null;

  constructor(battle: Battle, area: Area, random: Random, events: NightEvents) {
    this.#battle = battle;
    this.#area = area;
    this.#random = random;
    this.#events = events;
    this.#grid = new HordeGrid(battle.stage.world, area);
    this.#horde = new Horde(battle.stage.world, this.#grid, random);
    this.#director = new Director(battle.stage.world, this.#grid, this.#horde, random);
    this.#endsAt = battle.tick + REST_TICKS.first;
    battle.invite(this);
  }

  /** The very same object until something changes. */
  get state(): NightState {
    this.#state ??= {
      phase: this.#phase,
      wave: this.#wave,
      endsAt: this.#endsAt,
      left: this.#phase === NightPhase.wave ? this.#director.left : 0,
      survivors: this.#battle.fighters.map((fighter) => this.#survivorOf(fighter)),
    };
    return this.#state;
  }

  get poses(): ZombiePose[] {
    return Array.from(this.#horde.zombies, ({ id, kind, feet, yaw, action, hasHelmet, hasLegs }) => {
      return { id, kind, feet, yaw, action, hasHelmet, hasLegs };
    });
  }

  get targets(): Combatant[] {
    return Array.from(this.#horde.zombies, ({ id, feet, yaw, hasLegs }) => {
      return { id: FIRST_FOE_ID + id, team: null, feet, yaw, isCrouched: !hasLegs, isSheltered: false };
    });
  }

  /** The next night begins, in a village that is whole again. */
  restart(): void {
    this.#grid = new HordeGrid(this.#battle.stage.world, this.#area);
    this.#horde = new Horde(this.#battle.stage.world, this.#grid, this.#random);
    this.#director = new Director(this.#battle.stage.world, this.#grid, this.#horde, this.#random);
    this.#people.clear();
    this.#wave = 1;
    this.#enter(NightPhase.rest, this.#battle.tick + REST_TICKS.first);
  }

  equip(fighter: Fighter): void {
    fighter.ration();
    this.#state = null;
  }

  /** Nobody dies at once: they go down first. */
  saves(victim: Fighter): boolean {
    const person = this.#personOf(victim.id);
    const seconds = BLEEDING_SECONDS[person.falls] ?? BLEEDING_SECONDS[BLEEDING_SECONDS.length - 1] ?? 0;
    person.falls += 1;
    person.until = this.#battle.tick + seconds * TICKS_PER_SECOND;
    person.helpTicks = 0;
    victim.goDown(PISTOLS[victim.team]);
    this.#director.wentDown(victim.id);
    this.#state = null;
    return true;
  }

  injured({ shooter, from, victimId, damage, means, part }: Injury): HitNews | null {
    const zombie = this.#horde.find(victimId - FIRST_FOE_ID);
    if (zombie === undefined) {
      return null;
    }
    const { isKill } = this.#horde.strike(zombie, { part, damage });
    if (isKill) {
      const yaw = Math.atan2(from[0] - zombie.feet[0], from[2] - zombie.feet[2]);
      this.#events.fell({ tick: this.#battle.tick, zombieId: zombie.id, means: fallMeansOf(means), yaw });
      const killer = this.#battle.fighters.find(({ id }) => id === shooter.id);
      if (killer !== undefined) {
        this.#director.killed(killer.id, metresBetween(zombie, killer));
      }
      this.#state = null;
    }
    return { part: part === BodyPart.head ? HitPart.head : HitPart.body, isKill };
  }

  groundChanged(blocks: readonly Block[]): void {
    this.#grid.resurvey(blocks.map(({ place }) => place));
  }

  step(): void {
    const { tick, fighters } = this.#battle;
    if (fighters.length === 0 || this.#battle.standings.isOver) {
      return;
    }
    const prey = fighters.filter(({ isAlive, isDown }) => isAlive && !isDown).map(preyOf);
    this.#attack(prey);
    this.#tend(fighters);
    if (this.#phase === NightPhase.wave) {
      this.#director.step(prey, commonHealth(this.#wave));
    }
    if (prey.length === 0 && fighters.every(({ isAlive, isDown }) => !isAlive || isDown)) {
      this.#end(NightPhase.lost);
    } else if (this.#phase === NightPhase.rest && tick >= this.#endsAt) {
      this.#horde.scout(prey);
      this.#director.begin(this.#wave, fighters.length);
      this.#enter(NightPhase.wave, 0);
    } else if (this.#phase === NightPhase.wave && this.#director.left === 0) {
      this.#finishWave(fighters);
    }
  }

  #attack(prey: readonly Prey[]): void {
    const { blows, stuck } = this.#horde.step(prey);
    for (const blow of blows) {
      this.#land(blow);
    }
    for (const { id, kind, yaw } of stuck) {
      this.#horde.remove(id);
      this.#director.recall(kind);
      this.#events.fell({ tick: this.#battle.tick, zombieId: id, means: FallMeans.gone, yaw });
    }
  }

  #land({ zombie, preyId }: Blow): void {
    const victim = this.#battle.fighters.find(({ id }) => id === preyId);
    if (victim === undefined) {
      return;
    }
    const damage = blowDamage(this.#wave);
    this.#director.frighten(preyId, damage);
    this.#battle.injure({
      shooter: { id: FIRST_FOE_ID + zombie.id, team: null, tankId: null },
      from: zombie.feet,
      victimId: preyId,
      damage,
      means: KillMeans.mauled,
      part: null,
    });
    victim.slow();
  }

  /** Lets those bleed who are down, and be helped by whoever stands beside them and holds the key. */
  #tend(fighters: readonly Fighter[]): void {
    for (const victim of fighters.filter(({ isDown }) => isDown)) {
      const person = this.#personOf(victim.id);
      const helper = fighters.find((other) => {
        return other.isUsing && !other.isDown && other !== victim && metresBetween(preyOf(victim), other) < HELP.metres;
      });
      const before = person.helpTicks;
      person.helpTicks = helper === undefined ? 0 : before + 1;
      const isQuick = helper !== undefined && hasRation(helper.soldier.rations, Ration.flask);
      if (person.helpTicks >= (isQuick ? HELP.quickTicks : HELP.ticks)) {
        victim.getUp(HELP.health);
        this.#state = null;
      } else if (helper === undefined && this.#battle.tick >= person.until) {
        this.#battle.giveUp(victim);
        victim.wait(UNTIL_CALLED);
        this.#state = null;
      } else if (before !== person.helpTicks) {
        this.#state = null;
      }
    }
  }

  #finishWave(fighters: readonly Fighter[]): void {
    for (const fighter of fighters) {
      this.#personOf(fighter.id).falls = 0;
      if (fighter.isDown) {
        fighter.getUp(FULL_HEALTH);
      }
      fighter.wait(1);
    }
    if (this.#wave === DAWN_WAVE) {
      this.#end(NightPhase.dawn);
    } else {
      this.#wave += 1;
      this.#enter(NightPhase.rest, this.#battle.tick + REST_TICKS.between);
    }
  }

  #end(phase: NightPhase): void {
    this.#battle.finish();
    this.#enter(phase, this.#battle.standings.endsAt);
  }

  #enter(phase: NightPhase, endsAt: number): void {
    this.#phase = phase;
    this.#endsAt = endsAt;
    this.#state = null;
  }

  #personOf(id: number): Person {
    const known = this.#people.get(id) ?? { points: 0, falls: 0, until: 0, helpTicks: 0 };
    this.#people.set(id, known);
    return known;
  }

  #survivorOf({ id, isAlive, isDown }: Fighter): Survivor {
    const { points, until, helpTicks } = this.#personOf(id);
    const standing = isDown ? Fate.down : Fate.up;
    return {
      playerId: id,
      points,
      fate: isAlive ? standing : Fate.dead,
      until: isDown ? until : 0,
      revival: isDown ? Math.min(1, helpTicks / HELP.ticks) : 0,
    };
  }
}

function preyOf({ id, soldier }: Fighter): Prey {
  return { id, feet: soldier.body.feet };
}

function metresBetween({ feet }: Pick<Zombie, "feet">, { soldier }: Fighter): number {
  const [x, y, z] = soldier.body.feet;
  return Math.hypot(feet[0] - x, feet[1] - y, feet[2] - z);
}

function fallMeansOf(means: KillMeans): FallMeans {
  switch (means) {
    case KillMeans.headshot:
      return FallMeans.headshot;
    case KillMeans.blade:
      return FallMeans.blade;
    case KillMeans.blast:
    case KillMeans.crush:
    case KillMeans.crash:
    case KillMeans.downed:
      return FallMeans.blast;
    case KillMeans.shot:
    case KillMeans.fall:
    case KillMeans.mauled:
      return FallMeans.shot;
  }
}
