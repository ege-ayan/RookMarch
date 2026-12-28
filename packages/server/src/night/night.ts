import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { BodyPart } from "@rookmarch/shared/combat/hit-boxes";
import { fullHealth } from "@rookmarch/shared/combat/soldier";
import type { NightPlan } from "@rookmarch/shared/maps/game-map";
import { effectOf, type WeaponEffect } from "@rookmarch/shared/night/afflictions";
import { BOON_TICKS, Boon } from "@rookmarch/shared/night/boons";
import { CounterType, counterAt, counterInReach } from "@rookmarch/shared/night/counters";
import { doorOffers } from "@rookmarch/shared/night/doors";
import { NightPhase, type NightState } from "@rookmarch/shared/night/night-state";
import { hasRation, Ration } from "@rookmarch/shared/night/rations";
import { Call, IN_CRATES, OFFERS, type Offer, OfferKind, tunedForce } from "@rookmarch/shared/night/stores";
import { blowDamage, commonHealth, DAWN_WAVE, firstWaveOf, hourOf, WAVES_PER_HOUR } from "@rookmarch/shared/night/waves";
import { isHeavy, isSpecial, ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { extrasOf, ZOMBIE_TRAITS } from "@rookmarch/shared/night/zombie-traits";
import type { Purchase } from "@rookmarch/shared/protocol/client-message";
import { FallMeans, type FallNews, type ZombiePose } from "@rookmarch/shared/protocol/night-messages";
import { type HitNews, HitPart, KillMeans } from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { Team } from "@rookmarch/shared/team";
import type { Block } from "@rookmarch/shared/world/voxel-world";

import type { Random } from "../bots/aim.ts";
import { type Battle, FIRST_FOE_ID, type Foes } from "../match/battle.ts";
import type { Fighter } from "../match/fighter.ts";
import type { Burst, Combatant, Injury, Shooter } from "../match/projectiles.ts";
import { Bounties } from "./bounties.ts";
import { Calls } from "./calls.ts";
import { Clocks } from "./clocks.ts";
import { Director } from "./director.ts";
import { Doors } from "./doors.ts";
import { Gifts } from "./gifts.ts";
import { type Blow, Horde, type Prey, type StrikeResult } from "./horde.ts";
import { HordeGrid } from "./horde-grid.ts";
import { Machines } from "./machines.ts";
import { Mischief, splashOf } from "./mischief.ts";
import { Hope, Person } from "./person.ts";
import { DeedKind } from "./tricks/trick.ts";
import { afflictionsOf, sizeOf, type Zombie } from "./zombie.ts";

const REST_TICKS = {
  first: TICKS_PER_SECOND * 12,
  /** Whoever begins late in the night has a purse full of points, and nothing yet. */
  late: TICKS_PER_SECOND * 45,
  between: TICKS_PER_SECOND * 16,
  /** After one of the great ones. */
  afterHour: TICKS_PER_SECOND * 35,
} as const;
/** Those who are dead wait for the end of the wave, which nobody knows. */
const UNTIL_CALLED = 0xffff;

/** What everybody gets for a wave that is over, and whoever has helped someone up. */
const WAGES = { wave: 100, perWave: 10, help: 100 } as const;
/** What everybody finds after a wave, so that nobody is ever helpless. */
const FREE_MAGAZINES = 2;

/** Out in the fields the dead are everywhere: whoever stays there is hurt again and again. */
const STRAY = { fromTicks: TICKS_PER_SECOND * 5, everyTicks: TICKS_PER_SECOND / 2, damage: 12 } as const;

const HELP = { metres: 2.2, ticks: TICKS_PER_SECOND * 4, quickTicks: TICKS_PER_SECOND * 2, health: 60 } as const;

/** Those who eat carrots find the sore places. Whoever has a horseshoe feels better for a kill with a blade. */
const SHARP_EYES = 1.35;
const HORSESHOE_HEALTH = 12;
/** More than anything can take. */
const DEADLY = 1_000_000;
/** What a sure shot does to those that it does not kill. */
const SURE_SHOT_FORCE = 2;
/** What everybody gets for a quiet night, and on payday. */
const GIFT_POINTS = { quiet: 400, payday: 750 } as const;
/** The blow of the first waves, by which all that the special ones do is measured. */
const USUAL_BLOW = 25;

const PISTOLS: Readonly<Record<Team, typeof Weapon.colt | typeof Weapon.luger | typeof Weapon.tokarev>> = {
  [Team.allies]: Weapon.colt,
  [Team.axis]: Weapon.luger,
  [Team.comintern]: Weapon.tokarev,
};

/** How long it takes until the first wave of a night, whichever that is. */
function firstRest(wave: number): number {
  return wave === 1 ? REST_TICKS.first : REST_TICKS.late;
}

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
  #machines: Machines;
  #gifts: Gifts;
  #calls: Calls;
  #clocks: Clocks;
  /** What helps everybody now, and until which tick. */
  readonly #boons = new Map<Boon, number>();
  /** The first wave of a night, unless people have got further before. */
  readonly #firstWave: number;
  readonly #people = new Map<number, Person>();
  #phase: NightPhase = NightPhase.rest;
  #wave: number;
  #endsAt = 0;
  /** Null after every change, until somebody asks. */
  #state: NightState | null = null;

  /** The night begins with its hour of that number. */
  constructor(battle: Battle, plan: NightPlan, random: Random, events: NightEvents, hour = 1) {
    this.#battle = battle;
    this.#plan = plan;
    this.#random = random;
    this.#events = events;
    this.#grid = new HordeGrid(battle.stage.world, plan.area);
    this.#horde = new Horde(battle.stage.world, this.#grid, random);
    this.#director = new Director(battle.stage.world, this.#grid, this.#horde, random);
    this.#mischief = new Mischief(battle, this.#horde, random);
    this.#doors = new Doors(plan.doors);
    this.#machines = new Machines(plan.engines, battle, this.#horde, random);
    this.#gifts = new Gifts(random);
    this.#calls = new Calls(battle, this.#horde, random);
    this.#clocks = new Clocks(battle, this.#horde);
    this.#firstWave = firstWaveOf(hour);
    this.#wave = this.#firstWave;
    this.#endsAt = battle.tick + firstRest(this.#wave);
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
      heavies: Array.from(this.#horde.zombies)
        .filter(({ kind }) => isHeavy(kind))
        .map(({ kind, health, fullHealth: most }) => ({ kind, share: Math.max(0, health / most) })),
      puddles: this.#mischief.puddles,
      clocks: this.#clocks.all,
      gifts: this.#gifts.all,
      boons: Array.from(this.#boons, ([kind, until]) => ({ kind, until })),
      doors: this.#doors.missing(this.#battle.fighters.length),
      engines: this.#machines.states,
    };
    return this.#state;
  }

  get areAllSafe(): boolean {
    return this.#boons.has(Boon.ironSkin);
  }

  get poses(): ZombiePose[] {
    return Array.from(this.#horde.zombies, (zombie) => {
      const { id, kind, feet, yaw, action, hasHelmet, hasLegs } = zombie;
      return { id, kind, feet, yaw, action, hasHelmet, hasLegs, afflictions: afflictionsOf(zombie) };
    });
  }

  get targets(): Combatant[] {
    return Array.from(this.#horde.zombies, (zombie) => {
      const { id, kind, feet, yaw, hasLegs, hasHelmet } = zombie;
      const shape = {
        isCrouched: !hasLegs || kind === ZombieKind.creeper,
        size: sizeOf(zombie),
        extras: extrasOf(kind, hasHelmet),
      };
      return { id: FIRST_FOE_ID + id, team: null, feet, yaw, isSheltered: false, ...shape };
    });
  }

  /** The next night begins, in a village that is whole again. Whoever has lost goes on from the hour in which they did. */
  restart(): void {
    const isLost = this.#phase === NightPhase.lost;
    this.#grid = new HordeGrid(this.#battle.stage.world, this.#plan.area);
    this.#horde = new Horde(this.#battle.stage.world, this.#grid, this.#random);
    this.#director = new Director(this.#battle.stage.world, this.#grid, this.#horde, this.#random);
    this.#mischief = new Mischief(this.#battle, this.#horde, this.#random);
    this.#people.clear();
    this.#bounties = new Bounties();
    this.#doors = new Doors(this.#plan.doors);
    this.#machines = new Machines(this.#plan.engines, this.#battle, this.#horde, this.#random);
    this.#gifts = new Gifts(this.#random);
    this.#calls = new Calls(this.#battle, this.#horde, this.#random);
    this.#clocks = new Clocks(this.#battle, this.#horde);
    this.#boons.clear();
    this.#wave = isLost ? firstWaveOf(hourOf(this.#wave)) : this.#firstWave;
    this.#enter(NightPhase.rest, this.#battle.tick + firstRest(this.#wave));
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

  injured(injury: Injury): HitNews | null {
    const { shooter, victimId, damage, means, part, weapon } = injury;
    const zombie = this.#horde.find(victimId - FIRST_FOE_ID);
    if (zombie === undefined) {
      return null;
    }
    const force = damage * this.#forceOf(shooter, zombie, part);
    const isBlade = means === KillMeans.blade;
    const effect = effectOf(weapon);
    const { isKill, isBlocked } = this.#hurt(zombie, { ...injury, damage: force });
    if (isKill && isBlade) {
      this.#battle.fighters
        .find(({ id, soldier }) => id === shooter.id && hasRation(soldier.rations, Ration.horseshoe))
        ?.heal(HORSESHOE_HEALTH);
    } else if (!isKill) {
      this.#afflict(zombie, effect, injury);
    }
    this.#jump(zombie, effect, { ...injury, damage: force });
    return { part: isBlocked && zombie.hasHelmet ? HitPart.armour : hitPartOf(part), isKill };
  }

  /** How much more than usual somebody's hit does there. */
  #forceOf({ id }: Shooter, { kind }: Zombie, part: BodyPart | null): number {
    if (part === BodyPart.sore && splashOf(kind) !== null) {
      return DEADLY;
    }
    const isSure = this.#boons.has(Boon.sureShot);
    if (isSure && !isHeavy(kind)) {
      return DEADLY;
    }
    const rations = this.#battle.fighters.find((fighter) => fighter.id === id)?.soldier.rations ?? 0;
    const isTender = part === BodyPart.head || part === BodyPart.sore;
    const sharp = isTender && hasRation(rations, Ration.carrots) ? SHARP_EYES : 1;
    return tunedForce(this.#people.get(id)?.tuning ?? 0) * sharp * (isSure ? SURE_SHOT_FORCE : 1);
  }

  #afflict(zombie: Zombie, effect: WeaponEffect, { shooter, from }: Pick<Injury, "shooter" | "from">): void {
    const [x, z] = [zombie.feet[0] - from[0], zombie.feet[2] - from[2]];
    const metres = Math.max(0.1, Math.hypot(x, z));
    const towards = [x / metres, z / metres] as const;
    this.#horde.afflict(zombie, effect, { culpritId: shooter.id, commonHealth: commonHealth(this.#wave), towards });
  }

  /** Lets what jumps from one to the next go on to those that are near. */
  #jump(first: Zombie, effect: WeaponEffect, injury: Injury): void {
    if (effect.chain === undefined) {
      return;
    }
    const { targets, metres, share } = effect.chain;
    const near = Array.from(this.#horde.zombies)
      .filter((other) => other !== first && apart(other, first) < metres)
      .toSorted((one, other) => apart(one, first) - apart(other, first))
      .slice(0, targets);
    for (const [index, zombie] of near.entries()) {
      const damage = injury.damage * share ** (index + 1);
      if (!this.#hurt(zombie, { ...injury, damage, part: null }).isKill) {
        this.#afflict(zombie, effect, injury);
      }
    }
  }

  /** Takes so much from one of them, whatever the reason, with all that comes of it. */
  #hurt(
    zombie: Zombie,
    { shooter, from, damage, means, part }: Pick<Injury, "shooter" | "from" | "damage" | "means" | "part">,
  ): StrikeResult {
    const { health } = zombie;
    if (this.#horde.find(zombie.id) !== zombie) {
      // Something else in the same moment was quicker.
      return { isKill: false, isBlocked: false };
    }
    const result = this.#horde.strike(zombie, { part, damage });
    if (shooter.id < FIRST_FOE_ID) {
      this.#bounties.hurt(zombie.id, shooter.id, result.isBlocked ? 0 : Math.min(health, damage));
    }
    if (result.isKill) {
      const { tick } = this.#battle;
      const yaw = Math.atan2(from[0] - zombie.feet[0], from[2] - zombie.feet[2]);
      this.#events.fell({ tick, zombieId: zombie.id, means: fallMeansOf(means), yaw });
      this.#reward(zombie, shooter.id, means === KillMeans.headshot);
      this.#gifts.leave(zombie.kind, zombie.feet, tick);
      this.#mischief.spill(zombie, shooter);
    }
    if (isHeavy(zombie.kind)) {
      this.#state = null;
    }
    return result;
  }

  /** Something that was thrown has come to its end. */
  landed({ shooter, weapon, place }: Burst): void {
    if (weapon === Weapon.molotov) {
      const [x, , z] = place;
      const ground = this.#grid.heightOf(this.#grid.nodeNear(place));
      this.#mischief.ignite([x, ground, z], shooter.id);
      this.#state = null;
    } else if (weapon === Weapon.alarmClock) {
      this.#clocks.ring(place, shooter);
      this.#state = null;
    }
  }

  #reward(zombie: Zombie, killerId: number, isHeadshot: boolean): void {
    const { fighters } = this.#battle;
    const living = fighters.filter(({ isAlive }) => isAlive).map(({ id }) => id);
    const kill = { kind: zombie.kind, hour: hourOf(this.#wave), killerId, isHeadshot };
    const factor = this.#boons.has(Boon.doublePay) ? 2 : 1;
    for (const [id, points] of this.#bounties.payFor(zombie.id, kill, living, fighters.length)) {
      this.#personOf(id).points += points * factor;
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
    const isThere = counterInReach(this.#plan, this.state, customer.soldier.body.feet) === store;
    const isFit = customer.isAlive && !customer.isDown && customer.berth === null;
    const counter = isThere && isFit ? counterAt(this.#plan, store) : null;
    if (counter === null) {
      return;
    }
    const person = this.#personOf(customer.id);
    switch (counter.type) {
      case CounterType.store: {
        const wanted = OFFERS[counter.kind][offer];
        if (wanted !== undefined && person.buy(customer, wanted)) {
          this.#deliver(customer, wanted);
        }
        break;
      }
      case CounterType.door:
        this.#payForDoor(person, counter.index, offer);
        break;
      case CounterType.engine: {
        const price = offer === 0 ? this.#machines.priceOf(counter.index) : null;
        if (price !== null && person.pay(price)) {
          this.#machines.start(counter.index, customer);
        }
        break;
      }
    }
    this.#state = null;
  }

  /** Does what somebody has paid for that is not only for themselves. */
  #deliver(customer: Fighter, offer: Offer): void {
    if (offer.kind === OfferKind.lot) {
      const { first, second } = customer.soldier.arms.weapons;
      const others = IN_CRATES.filter((weapon) => weapon !== first && weapon !== second);
      customer.takeUp(others[Math.floor(this.#random() * others.length)] ?? Weapon.nailer);
    } else if (offer.kind === OfferKind.repair) {
      this.#battle.rebuild(this.#doors.openBoxes);
    } else if (offer.kind === OfferKind.call) {
      this.#ring(offer.call, customer);
    }
  }

  /** Somebody asks for help by telephone. */
  #ring(call: Call, { id, team }: Fighter): void {
    if (call === Call.supplies) {
      this.#supply();
    } else {
      this.#calls.order(call, { id, team, tankId: null });
    }
  }

  #supply(): void {
    for (const fighter of this.#battle.fighters.filter(({ isAlive, isDown }) => isAlive && !isDown)) {
      fighter.loadUp();
      fighter.takeThrown();
    }
  }

  /** Something helps everybody from now on. */
  #grant(boon: Boon): void {
    const ticks = BOON_TICKS[boon];
    if (ticks > 0) {
      this.#boons.set(boon, this.#battle.tick + ticks);
    }
    switch (boon) {
      case Boon.fullLoad:
        this.#supply();
        break;
      case Boon.quiet:
        this.#sendToBed();
        this.#payAll(GIFT_POINTS.quiet);
        break;
      case Boon.goodAsNew:
        this.#battle.rebuild(this.#doors.openBoxes);
        break;
      case Boon.coldSnap:
        this.#horde.enchant(ZombieAction.stunned, ticks);
        break;
      case Boon.payday:
        this.#payAll(GIFT_POINTS.payday);
        break;
      case Boon.sureShot:
      case Boon.doublePay:
      case Boon.ironSkin:
        break;
    }
  }

  #payAll(points: number): void {
    for (const { id } of this.#battle.fighters) {
      this.#personOf(id).points += points;
    }
  }

  /** All ordinary ones lie down again. */
  #sendToBed(): void {
    for (const zombie of Array.from(this.#horde.zombies)) {
      if (!(isHeavy(zombie.kind) || isSpecial(zombie.kind))) {
        this.#horde.remove(zombie.id);
        this.#lose(zombie, FallMeans.shot);
      }
    }
  }

  #payForDoor(person: Person, door: number, offer: number): void {
    const missing = this.#doors.missing(this.#battle.fighters.length)[door] ?? 0;
    const points = doorOffers(missing)[offer] ?? 0;
    if (person.pay(points)) {
      this.#doors.pay(door, points);
    }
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
    this.#tick(fighters);
    this.#tend(fighters);
    for (const fighter of fighters) {
      this.#punishStraying(fighter);
    }
    if (this.#phase === NightPhase.wave && this.#director.step(prey, commonHealth(this.#wave))) {
      this.#state = null;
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

  /** Lets everything go on that is neither somebody nor one of the dead. */
  #tick(fighters: readonly Fighter[]): void {
    const { tick } = this.#battle;
    this.#mischief.force = blowDamage(this.#wave) / USUAL_BLOW;
    this.#mischief.commonHealth = commonHealth(this.#wave);
    const before = this.#machines.states;
    this.#work(fighters);
    this.#calls.step(fighters.filter(({ isAlive }) => isAlive).map(({ soldier }) => soldier.body.feet));
    const isUp = fighters.filter(({ isAlive, isDown }) => isAlive && !isDown);
    const { taken, hasChanged } = this.#gifts.take(
      isUp.map(({ soldier }) => soldier.body.feet),
      tick,
    );
    for (const boon of taken) {
      this.#grant(boon);
    }
    const over = Array.from(this.#boons).filter(([, until]) => until <= tick);
    for (const [boon] of over) {
      this.#boons.delete(boon);
    }
    const news = [this.#mischief.step(fighters), this.#clocks.step(), hasChanged, over.length > 0];
    if (news.includes(true) || before !== this.#machines.states) {
      this.#state = null;
    }
  }

  /** Lets the machines do to everybody what they do. */
  #work(fighters: readonly Fighter[]): void {
    const { bitten, torn } = this.#machines.step(commonHealth(this.#wave), fighters);
    const cause = { means: KillMeans.shot, part: null } as const;
    for (const { zombie, damage, culpritId, effect } of bitten) {
      const injury = { ...cause, damage, shooter: { id: culpritId, team: null, tankId: null }, from: zombie.feet };
      if (!this.#hurt(zombie, injury).isKill) {
        this.#afflict(zombie, effect, injury);
      }
    }
    for (const { fighter, damage } of torn.filter(({ fighter: { isAlive, isDown } }) => isAlive && !isDown)) {
      const shooter = { id: FIRST_FOE_ID, team: null, tankId: null };
      const from = fighter.soldier.body.feet;
      this.#battle.injure({
        ...cause,
        shooter,
        from,
        victimId: fighter.id,
        damage,
        means: KillMeans.mauled,
        weapon: null,
      });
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
    const { blows, deeds, stuck, scorched } = this.#horde.step(prey);
    for (const { zombie, culpritId, damage } of scorched) {
      const shooter = { id: culpritId, team: null, tankId: null };
      this.#hurt(zombie, { shooter, from: zombie.feet, damage, means: KillMeans.shot, part: null });
    }
    for (const blow of blows) {
      this.#land(blow);
    }
    for (const deed of deeds) {
      if (deed.kind === DeedKind.summon && deed.count !== null) {
        this.#director.ambush(deed.count, deed.of, prey, commonHealth(this.#wave));
      } else if (deed.kind === DeedKind.summon) {
        this.#director.summon();
        this.#mischief.excite(deed.zombie);
      } else {
        this.#mischief.commit(deed);
      }
      if (deed.kind === DeedKind.burst) {
        this.#lose(deed.zombie, FallMeans.blast);
      }
      // It may have mended somebody, or called up more of them.
      this.#state = null;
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
      const isHourOver = this.#wave % WAVES_PER_HOUR === 0;
      this.#wave += 1;
      this.#enter(NightPhase.rest, this.#battle.tick + (isHourOver ? REST_TICKS.afterHour : REST_TICKS.between));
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

function apart(one: Zombie, other: Zombie): number {
  return Math.hypot(...one.feet.map((at, axis) => at - (other.feet[axis] ?? 0)));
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
