import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { BodyPart } from "@rookmarch/shared/combat/hit-boxes";
import { fullHealth } from "@rookmarch/shared/combat/soldier";
import type { NightPlan } from "@rookmarch/shared/maps/game-map";
import { counterInReach, doorOffers } from "@rookmarch/shared/night/doors";
import { NightPhase, type NightState } from "@rookmarch/shared/night/night-state";
import { hasRation, Ration } from "@rookmarch/shared/night/rations";
import { OFFERS, tunedForce } from "@rookmarch/shared/night/stores";
import { blowDamage, commonHealth, DAWN_WAVE } from "@rookmarch/shared/night/waves";
import { extrasOf, isHeavy, ZOMBIE_TRAITS, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import type { Purchase } from "@rookmarch/shared/protocol/client-message";
import { FallMeans, type FallNews, type ZombiePose } from "@rookmarch/shared/protocol/night-messages";
import { type HitNews, HitPart, KillMeans } from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { Team } from "@rookmarch/shared/team";
import type { Block } from "@rookmarch/shared/world/voxel-world";

import type { Random } from "../bots/aim.ts";
import { type Battle, FIRST_FOE_ID, type Foes } from "../match/battle.ts";
import type { Fighter } from "../match/fighter.ts";
import type { Combatant, Injury } from "../match/projectiles.ts";
import { Bounties } from "./bounties.ts";
import { Director } from "./director.ts";
import { Doors } from "./doors.ts";
import { type Blow, Horde, type Prey } from "./horde.ts";
import { HordeGrid } from "./horde-grid.ts";
import { Mischief } from "./mischief.ts";
import { Hope, Person } from "./person.ts";
import { DeedKind } from "./tricks/trick.ts";
import { sizeOf, type Zombie } from "./zombie.ts";

const REST_TICKS = { first: TICKS_PER_SECOND * 12, between: TICKS_PER_SECOND * 25 } as const;
/** Those who are dead wait for the end of the wave, which nobody knows. */
const UNTIL_CALLED = 0xffff;

/** What everybody gets for a wave that is over, and whoever has helped someone up. */
const WAGES = { wave: 100, perWave: 10, help: 100 } as const;
/** What everybody finds after a wave, so that nobody is ever helpless. */
const FREE_MAGAZINES = 2;

/** Out in the fields the dead are everywhere: whoever stays there is hurt again and again. */
const STRAY = { fromTicks: TICKS_PER_SECOND * 5, everyTicks: TICKS_PER_SECOND / 2, damage: 12 } as const;

const HELP = { metres: 2.2, ticks: TICKS_PER_SECOND * 4, quickTicks: TICKS_PER_SECOND * 2, health: 60 } as const;

const PISTOLS: Readonly<Record<Team, typeof Weapon.colt | typeof Weapon.luger | typeof Weapon.tokarev>> = {
  [Team.allies]: Weapon.colt,
  [Team.axis]: Weapon.luger,
  [Team.comintern]: Weapon.tokarev,
};

export type NightEvents = { fell: (news: FallNews) => void };

/** One night after the other: waves of the dead, and what becomes of the people. */
export class Night implements Foes {
  readonly #battle: Battle;
  readonly #plan: NightPlan;
  readonly #events: NightEvents;
  readonly #random: Random;
  #grid: HordeGrid;
  #horde: Horde;
  #director: Director;
  #mischief: Mischief;
  #bounties = new Bounties();
  #doors: Doors;
  readonly #people = new Map<number, Person>();
  #phase: NightPhase = NightPhase.rest;
  #wave = 1;
  #endsAt = 0;
  /** Null after every change, until somebody asks. */
  #state: NightState | null = null;

  constructor(battle: Battle, plan: NightPlan, random: Random, events: NightEvents) {
    this.#battle = battle;
    this.#plan = plan;
    this.#random = random;
    this.#events = events;
    this.#grid = new HordeGrid(battle.stage.world, plan.area);
    this.#horde = new Horde(battle.stage.world, this.#grid, random);
    this.#director = new Director(battle.stage.world, this.#grid, this.#horde, random);
    this.#mischief = new Mischief(battle, this.#horde);
    this.#doors = new Doors(plan.doors);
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
      survivors: this.#battle.fighters.map((fighter) => this.#personOf(fighter.id).asTold(fighter, HELP.ticks)),
      heavy: this.#heavy,
      pools: this.#mischief.pools,
      doors: this.#doors.missing(this.#battle.fighters.length),
    };
    return this.#state;
  }

  get #heavy(): NightState["heavy"] {
    const heavy = Array.from(this.#horde.zombies).find(({ kind }) => isHeavy(kind));
    return heavy === undefined ? null : { kind: heavy.kind, share: heavy.health / heavy.fullHealth };
  }

  get poses(): ZombiePose[] {
    return Array.from(this.#horde.zombies, ({ id, kind, feet, yaw, action, hasHelmet, hasLegs }) => {
      return { id, kind, feet, yaw, action, hasHelmet, hasLegs };
    });
  }

  get targets(): Combatant[] {
    return Array.from(this.#horde.zombies, (zombie) => {
      const { id, kind, feet, yaw, hasLegs, hasHelmet } = zombie;
      const shape = { isCrouched: !hasLegs, size: sizeOf(zombie), extras: extrasOf(kind, hasHelmet) };
      return { id: FIRST_FOE_ID + id, team: null, feet, yaw, isSheltered: false, ...shape };
    });
  }

  /** The next night begins, in a village that is whole again. */
  restart(): void {
    this.#grid = new HordeGrid(this.#battle.stage.world, this.#plan.area);
    this.#horde = new Horde(this.#battle.stage.world, this.#grid, this.#random);
    this.#director = new Director(this.#battle.stage.world, this.#grid, this.#horde, this.#random);
    this.#mischief = new Mischief(this.#battle, this.#horde);
    this.#people.clear();
    this.#bounties = new Bounties();
    this.#doors = new Doors(this.#plan.doors);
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
    if (person.usesCharm(victim)) {
      victim.cling();
      return true;
    }
    person.goDown(victim, this.#battle.tick, this.#battle.fighters.length === 1);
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
    const force = damage * tunedForce(this.#people.get(shooter.id)?.tuning ?? 0);
    const { health } = zombie;
    const { isKill, isBlocked } = this.#horde.strike(zombie, { part, damage: force });
    if (shooter.id < FIRST_FOE_ID) {
      this.#bounties.hurt(zombie.id, shooter.id, isBlocked ? 0 : Math.min(health, force));
    }
    if (isKill) {
      const yaw = Math.atan2(from[0] - zombie.feet[0], from[2] - zombie.feet[2]);
      this.#events.fell({ tick: this.#battle.tick, zombieId: zombie.id, means: fallMeansOf(means), yaw });
      this.#reward(zombie, shooter.id, means === KillMeans.headshot);
      if (zombie.kind === ZombieKind.drowned) {
        this.#mischief.spill(zombie, shooter);
      }
    }
    if (isHeavy(zombie.kind)) {
      this.#state = null;
    }
    return { part: isBlocked && zombie.hasHelmet ? HitPart.armour : hitPartOf(part), isKill };
  }

  #reward(zombie: Zombie, killerId: number, isHeadshot: boolean): void {
    const { fighters } = this.#battle;
    const living = fighters.filter(({ isAlive }) => isAlive).map(({ id }) => id);
    const kill = { kind: zombie.kind, killerId, isHeadshot };
    for (const [id, points] of this.#bounties.payFor(zombie.id, kill, living, fighters.length)) {
      this.#personOf(id).points += points;
    }
    const killer = fighters.find(({ id }) => id === killerId);
    if (killer !== undefined) {
      this.#director.killed(killer.id, metresBetween(zombie, killer));
      if (killer.isDown && this.#personOf(killer.id).hope === Hope.kill) {
        killer.getUp(HELP.health);
      }
    }
    this.#state = null;
  }

  /** Someone wants to buy something. Nothing happens if they cannot. */
  sell(customer: Fighter, { store, offer }: Purchase): void {
    const { stores } = this.#plan;
    const isThere = counterInReach(this.#plan, this.state.doors, customer.soldier.body.feet) === store;
    const isFit = customer.isAlive && !customer.isDown && customer.berth === null;
    if (!(isThere && isFit)) {
      return;
    }
    const person = this.#personOf(customer.id);
    const site = stores[store];
    const wanted = site === undefined ? undefined : OFFERS[site.kind][offer];
    const isDone =
      site === undefined
        ? this.#payForDoor(person, store - stores.length, offer)
        : wanted !== undefined && person.buy(customer, wanted);
    if (isDone) {
      this.#state = null;
    }
  }

  #payForDoor(person: Person, door: number, offer: number): boolean {
    const missing = this.#doors.missing(this.#battle.fighters.length)[door] ?? 0;
    const points = doorOffers(missing)[offer] ?? 0;
    const isPaid = person.pay(points);
    if (isPaid) {
      this.#doors.pay(door, points);
    }
    return isPaid;
  }

  #openDoors(people: number): void {
    for (const box of this.#doors.takePaid(people)) {
      this.#battle.clear(box);
      this.#state = null;
    }
  }

  groundChanged(blocks: readonly Block[]): void {
    this.#grid.resurvey(blocks.map(({ place }) => place));
  }

  step(): void {
    const { tick, fighters } = this.#battle;
    if (fighters.length === 0 || this.#battle.standings.isOver) {
      return;
    }
    this.#openDoors(fighters.length);
    const prey = fighters.filter(({ isAlive, isDown }) => isAlive && !isDown).map(preyOf);
    this.#attack(prey);
    if (this.#mischief.step(fighters)) {
      this.#state = null;
    }
    this.#tend(fighters);
    for (const fighter of fighters) {
      this.#punishStraying(fighter);
    }
    if (this.#phase === NightPhase.wave) {
      this.#director.step(prey, commonHealth(this.#wave));
    }
    if (prey.length === 0 && !fighters.some((fighter) => this.#canGoOn(fighter))) {
      this.#end(NightPhase.lost);
    } else if (this.#phase === NightPhase.rest && tick >= this.#endsAt) {
      this.#horde.scout(prey);
      this.#director.begin(this.#wave, fighters.length);
      this.#enter(NightPhase.wave, 0);
    } else if (this.#phase === NightPhase.wave && this.#director.left === 0) {
      this.#finishWave(fighters);
    }
  }

  /** Whether somebody stands, or could still get up by themselves. */
  #canGoOn({ id, isAlive, isDown }: Fighter): boolean {
    return isAlive && (!isDown || this.#personOf(id).hope !== Hope.none);
  }

  #punishStraying({ id, isAlive, isDown, soldier }: Fighter): void {
    const person = this.#personOf(id);
    const { x, z, width, depth } = this.#plan.area;
    const [east, , south] = soldier.body.feet;
    const isInside = east >= x && east <= x + width && south >= z && south <= z + depth;
    person.strayTicks = isInside || !isAlive || isDown ? 0 : person.strayTicks + 1;
    if (person.strayTicks > STRAY.fromTicks && person.strayTicks % STRAY.everyTicks === 0) {
      const shooter = { id: FIRST_FOE_ID, team: null, tankId: null };
      const injury = { from: soldier.body.feet, victimId: id, damage: STRAY.damage, part: null };
      this.#battle.injure({ shooter, ...injury, means: KillMeans.mauled, weapon: null });
    }
  }

  #attack(prey: readonly Prey[]): void {
    const { blows, deeds, stuck } = this.#horde.step(prey);
    for (const blow of blows) {
      this.#land(blow);
    }
    for (const deed of deeds) {
      if (deed.kind === DeedKind.summon) {
        this.#director.summon();
        this.#mischief.excite(deed.zombie);
      } else {
        this.#mischief.commit(deed);
      }
      if (deed.kind === DeedKind.burst) {
        this.#lose(deed.zombie, FallMeans.blast);
      }
    }
    for (const zombie of stuck) {
      this.#horde.remove(zombie.id);
      this.#director.recall(zombie);
      this.#lose(zombie, FallMeans.gone);
    }
  }

  /** One of them comes to its end without anybody's help. */
  #lose({ id, yaw }: Zombie, means: FallMeans): void {
    this.#bounties.forget(id);
    this.#events.fell({ tick: this.#battle.tick, zombieId: id, means, yaw });
    this.#state = null;
  }

  #land({ zombie, preyId }: Blow): void {
    const victim = this.#battle.fighters.find(({ id }) => id === preyId);
    if (victim === undefined) {
      return;
    }
    const damage = blowDamage(this.#wave) * ZOMBIE_TRAITS[zombie.kind].force;
    this.#director.frighten(preyId, damage);
    this.#battle.injure({
      shooter: { id: FIRST_FOE_ID + zombie.id, team: null, tankId: null },
      from: zombie.feet,
      victimId: preyId,
      damage,
      means: KillMeans.mauled,
      weapon: null,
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
      if (helper !== undefined && person.helpTicks >= (isQuick ? HELP.quickTicks : HELP.ticks)) {
        this.#personOf(helper.id).points += WAGES.help;
        victim.getUp(HELP.health);
      } else if (helper === undefined && this.#battle.tick >= person.until) {
        this.#endHope(victim, person);
      } else if (before === person.helpTicks) {
        continue;
      }
      this.#state = null;
    }
  }

  /** The time of someone is over who is down. */
  #endHope(victim: Fighter, person: Person): void {
    if (person.hope === Hope.salts) {
      victim.useUp(Ration.salts);
      victim.getUp(HELP.health);
    } else {
      this.#battle.giveUp(victim);
      victim.wait(UNTIL_CALLED);
    }
  }

  #finishWave(fighters: readonly Fighter[]): void {
    for (const fighter of fighters) {
      const person = this.#personOf(fighter.id);
      person.rest();
      person.points += WAGES.wave + WAGES.perWave * this.#wave;
      if (fighter.isDown) {
        fighter.getUp(fullHealth(fighter.soldier));
      }
      fighter.loadUp(FREE_MAGAZINES);
      fighter.takeThrown();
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
    const known = this.#people.get(id) ?? new Person(this.#wave);
    this.#people.set(id, known);
    return known;
  }
}

function preyOf({ id, soldier }: Fighter): Prey {
  return { id, feet: soldier.body.feet };
}

function metresBetween({ feet }: Pick<Zombie, "feet">, { soldier }: Fighter): number {
  const [x, y, z] = soldier.body.feet;
  return Math.hypot(feet[0] - x, feet[1] - y, feet[2] - z);
}

function hitPartOf(part: BodyPart | null): HitPart {
  return part === BodyPart.head || part === BodyPart.sore ? HitPart.head : HitPart.body;
}

function fallMeansOf(means: KillMeans): FallMeans {
  switch (means) {
    case KillMeans.headshot:
      return FallMeans.headshot;
    case KillMeans.blade:
    case KillMeans.struck:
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
