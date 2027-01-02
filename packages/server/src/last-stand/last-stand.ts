import { sandbagWall } from "@rookmarch/shared/building/sandbags";
import { FULL_HEALTH } from "@rookmarch/shared/combat/soldier";
import { drawChoices, type StandChoice } from "@rookmarch/shared/last-stand/choices";
import { Condition } from "@rookmarch/shared/last-stand/conditions";
import { Find } from "@rookmarch/shared/last-stand/finds";
import type { BuildOrder } from "@rookmarch/shared/last-stand/placing";
import {
  groundsOf,
  isAtPosition,
  metresBetween,
  positionOn,
  positionsOn,
  type StandPosition,
} from "@rookmarch/shared/last-stand/positions";
import { drawPush, FIRST_BLOW, marchTicks, type Push, STAND_TICKS } from "@rookmarch/shared/last-stand/pushes";
import { type Defender, StandPhase, type StandState } from "@rookmarch/shared/last-stand/stand-state";
import type { FlatPlace } from "@rookmarch/shared/maps/game-map";
import { groundedAt } from "@rookmarch/shared/maps/stage";
import { effectOf } from "@rookmarch/shared/night/afflictions";
import { ZOMBIE_TRAITS } from "@rookmarch/shared/night/zombie-traits";
import { FallMeans, type FallNews, type ZombiePose } from "@rookmarch/shared/protocol/night-messages";
import { type HitNews, KillMeans } from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";
import type { Block } from "@rookmarch/shared/world/voxel-world";

import type { Random } from "../bots/aim.ts";
import { type Battle, FIRST_FOE_ID, type Foes } from "../match/battle.ts";
import type { Fighter } from "../match/fighter.ts";
import type { Combatant, Injury } from "../match/projectiles.ts";
import { fallMeansOf, hitPartOf } from "../night/hit-news.ts";
import { type Blow, Horde, type Prey } from "../night/horde.ts";
import { HordeGrid } from "../night/horde-grid.ts";
import { posesOf, targetsOf } from "../night/horde-shown.ts";
import { Mischief } from "../night/mischief.ts";
import { Senses } from "../night/senses.ts";
import { type Deed, DeedKind } from "../night/tricks/trick.ts";
import type { Zombie } from "../night/zombie.ts";
import { Aid } from "./aid.ts";
import { Approaches } from "./approaches.ts";
import { Arrivals } from "./arrivals.ts";
import { Caches } from "./caches.ts";
import { Crossroads } from "./crossroads.ts";
import { Devices } from "./devices.ts";
import { Muster } from "./muster.ts";
import { Rucksacks } from "./rucksacks.ts";
import { PARTS_IN_A_DROP, Supplies } from "./supplies.ts";

export type StandEvents = { fell: (news: FallNews) => void };
export type StandSetup = { battle: Battle; random: Random; events: StandEvents };

/** The position is told to be overrun in so many steps, so that not every tick is news. */
const OVERRUN_STEPS = 40;
/** Whoever is at the position wins back lost time at this share of the speed. */
const WINS_BACK = 0.5;

/** With steel cores a hit does so much more, and with a flask a kill gives back so much health. */
const STEEL_FORCE = 1.25;
const HEALTH_PER_KILL = 5;

/** From so far on the dead walk straight at somebody. */
const CHASE_METRES = 13;

/** What people have to build with at first. */
const FIRST_PARTS = 5;
/** How many boxes of parts lie around a position and along the way there, and how far off, in metres. */
const CACHES = { around: 5, between: 6, near: { from: 13, to: 36 }, aside: { from: 2, to: 20 } } as const;
/** No sandbag lies higher above the middle of a position, as some would stand on top of what is there already. */
const WALL_METRES = 1.5;
/** Supplies come down about half way to the next position, and no further from there than this, in metres. */
const DROP_METRES = 18;
/** Whoever of the dead is left behind this far does not come after people any more, in metres. */
const LEFT_BEHIND = { metres: 80, every: TICKS_PER_SECOND } as const;

/** Everything that is new in every match. */
type Field = {
  /** The numbers of the positions that people have been at, in order. The last one is held, or the goal of a march. */
  past: readonly number[];
  condition: Condition;
  /** The push that goes on, or that comes next. */
  push: Push;
  crossroads: Crossroads;
  rucksacks: Rucksacks;
  ways: Approaches;
  caches: Caches;
  devices: Devices;
  grid: HordeGrid;
  horde: Horde;
  muster: Muster;
  mischief: Mischief;
  aid: Aid;
  senses: Senses;
  arrivals: Arrivals;
  supplies: Supplies;
};

/** People hold one position after the other against a horde, for as long as they dare to. */
export class LastStand implements Foes {
  /** Nobody is ever spared. */
  readonly areAllSafe = false;
  readonly ownsFires = false;
  readonly #setup: StandSetup;
  #field: Field;
  #phase: StandPhase = StandPhase.preparation;
  /** Counts the pushes, from 1 on. */
  #push = 1;
  /** How many pushes people have held. */
  #held = 0;
  #endsAt: number;
  /** For how many ticks nobody has been at the position. */
  #overrunTicks = 0;
  #isFortified = false;
  #isStale = true;
  /** What everybody was told last. */
  #state: StandState | null = null;

  constructor(setup: StandSetup) {
    const { battle } = setup;
    this.#setup = setup;
    this.#field = opened(setup, null);
    this.#endsAt = battle.tick + STAND_TICKS.preparation;
    battle.invite(this);
  }

  /** The very same object until something changes. */
  get state(): StandState {
    if (this.#state === null || this.#isStale) {
      const { muster, supplies, caches, devices, condition, crossroads } = this.#field;
      const { untilRush } = muster;
      const isSilent = condition === Condition.silence && this.#phase !== StandPhase.march;
      const isUnknown = isSilent || this.#phase === StandPhase.crossroads;
      this.#state = {
        ...{ phase: this.#phase, position: this.#number, condition, push: this.#push },
        ...{ held: this.#held, endsAt: this.#endsAt },
        ...{ bearings: isUnknown ? [] : muster.bearings, choices: crossroads.choices, drop: supplies.drop },
        ...{ rush: muster.kind, rushes: muster.rushes },
        ...{ parts: devices.parts, caches: caches.places, devices: devices.all },
        rushAt: untilRush === null ? 0 : this.#setup.battle.tick + untilRush,
        overrun: this.#overrunShare,
        defenders: this.#defenders,
      };
      this.#isStale = false;
    }
    return this.#state;
  }

  get #defenders(): Defender[] {
    const { aid, crossroads, rucksacks } = this.#field;
    return aid.defenders.map((one) => ({
      ...one,
      vote: crossroads.voteOf(one.playerId),
      finds: rucksacks.findsOf(one.playerId),
      offer: rucksacks.offerTo(one.playerId),
    }));
  }

  get poses(): ZombiePose[] {
    return posesOf(this.#field.horde);
  }

  get targets(): Combatant[] {
    return [...targetsOf(this.#field.horde), ...this.#field.devices.targets];
  }

  get #number(): number {
    return this.#field.past.at(-1) ?? 0;
  }

  /** The one that is held, or to which everybody is going. */
  get #position(): StandPosition {
    return positionOn(this.#setup.battle.stage.map.id, this.#number);
  }

  get #playerIds(): number[] {
    return this.#setup.battle.fighters.map(({ id }) => id);
  }

  get #overrunShare(): number {
    return Math.ceil((this.#overrunTicks / STAND_TICKS.overrun) * OVERRUN_STEPS) / OVERRUN_STEPS;
  }

  /** People begin again from another position, in a world that is whole again. */
  restart(): void {
    const { tick } = this.#setup.battle;
    this.#field = opened(this.#setup, this.#field.past[0] ?? null);
    this.#push = 1;
    this.#held = 0;
    this.#overrunTicks = 0;
    this.#isFortified = false;
    this.#enter(StandPhase.preparation, tick + STAND_TICKS.preparation);
  }

  equip(fighter: Fighter): void {
    fighter.respawnsByItself = true;
    this.#field.rucksacks.equip(fighter);
    this.#isStale = true;
  }

  left({ id }: Fighter): void {
    const { aid, crossroads, rucksacks } = this.#field;
    for (const keeper of [aid, crossroads, rucksacks]) {
      keeper.forget(id);
    }
    this.#isStale = true;
  }

  /** Nobody dies at once: they go down first. */
  saves(victim: Fighter): boolean {
    this.#field.aid.layDown(victim);
    this.#isStale = true;
    return true;
  }

  /** Somebody wants to set something up. */
  build(builder: Fighter, order: BuildOrder): void {
    if (!this.#setup.battle.standings.isOver) {
      this.#isStale = this.#field.devices.build(builder, order) || this.#isStale;
    }
  }

  /** Somebody says where they want to go from here. */
  vote({ id }: Fighter, choice: number): void {
    this.#isStale = this.#field.crossroads.vote(id, choice) || this.#isStale;
  }

  /** Somebody takes one of the things that are offered to them. */
  take(fighter: Fighter, find: Find): void {
    this.#isStale = this.#field.rucksacks.take(fighter, find) || this.#isStale;
  }

  injured(injury: Injury): HitNews | null {
    const { horde, devices, rucksacks } = this.#field;
    if (devices.hit(injury)) {
      this.#isStale = true;
      return null;
    }
    const { shooter, from, victimId, means, part, weapon } = injury;
    const isSteel = weapon !== null && rucksacks.has(shooter.id, Find.steelCores);
    const damage = injury.damage * (isSteel ? STEEL_FORCE : 1);
    const zombie = horde.find(victimId - FIRST_FOE_ID);
    if (zombie === undefined) {
      return null;
    }
    const { isKill, isBlocked } = horde.strike(zombie, { part, damage });
    const [wayX, wayZ] = [zombie.feet[0] - from[0], zombie.feet[2] - from[2]];
    if (isKill) {
      this.#tellFall(zombie, fallMeansOf(means), Math.atan2(-wayX, -wayZ));
      const killer = this.#setup.battle.fighters.find(({ id }) => id === shooter.id);
      if (killer !== undefined) {
        this.#reward(killer);
      }
    } else {
      const metres = Math.max(0.01, Math.hypot(wayX, wayZ));
      const towards = [wayX / metres, wayZ / metres] as const;
      horde.afflict(zombie, effectOf(weapon), { culpritId: shooter.id, commonHealth: horde.commonHealth, towards });
    }
    return { part: isBlocked ? hitPartOf(null) : hitPartOf(part), isKill, damage };
  }

  /** Somebody has laid one of the dead to rest. */
  #reward(killer: Fighter): void {
    const { aid, rucksacks } = this.#field;
    if (killer.isDown) {
      aid.killed(killer);
      this.#isStale = true;
    } else if (killer.isAlive && rucksacks.has(killer.id, Find.flask)) {
      killer.heal(HEALTH_PER_KILL);
    }
  }

  landed(): void {
    // What people throw does nothing here that it does not do in any battle.
  }

  groundChanged(blocks: readonly Block[]): void {
    this.#field.grid.resurvey(blocks.map(({ place }) => place));
    this.#field.devices.settle();
    this.#isStale ||= this.#field.devices.all.length > 0;
  }

  step(): void {
    const { battle } = this.#setup;
    const { muster, aid, devices, caches } = this.#field;
    if (battle.fighters.length === 0 || battle.standings.isOver) {
      return;
    }
    this.#fortify();
    const prey = this.#listen();
    this.#letThemAct(prey);
    const isRushing = muster.step(prey, battle.fighters.length);
    const found = caches.step(battle.fighters);
    devices.parts += found;
    const isWorked = devices.step();
    this.#isStale = aid.step() || isRushing || found > 0 || isWorked || this.#isStale;
    this.#leaveBehind(prey);
    this.#bringSupplies(prey);
    this.#watchPosition();
    if (!aid.hasHope || this.#overrunTicks >= STAND_TICKS.overrun) {
      this.#end(StandPhase.lost);
    } else if (battle.tick >= this.#endsAt || this.#hasArrived || this.#field.crossroads.hasHeard(this.#playerIds)) {
      this.#goOn(prey);
    }
  }

  /** Whether everybody who can walk has come to the next position. */
  get #hasArrived(): boolean {
    const walking = this.#setup.battle.fighters.filter(({ isAlive, isDown }) => isAlive && !isDown);
    const isThere = walking.every(({ soldier }) => isAtPosition(this.#position, soldier.body.feet));
    return this.#phase === StandPhase.march && walking.length > 0 && isThere;
  }

  /** Once a second, those are forgotten whom everybody has got away from. */
  #leaveBehind(prey: readonly Prey[]): void {
    const { horde } = this.#field;
    if (this.#phase === StandPhase.push || prey.length === 0 || this.#setup.battle.tick % LEFT_BEHIND.every !== 0) {
      return;
    }
    for (const zombie of Array.from(horde.zombies)) {
      const [x, , z] = zombie.feet;
      if (prey.every(({ feet }) => Math.hypot(feet[0] - x, feet[2] - z) > LEFT_BEHIND.metres)) {
        this.#lose(zombie, FallMeans.gone);
      }
    }
  }

  /** Whoever opens the box gets ammunition for everybody, and parts. */
  #bringSupplies(prey: readonly Prey[]): void {
    const { supplies, muster, devices } = this.#field;
    const { landedAt, isOpened } = supplies.step();
    if (landedAt !== null) {
      muster.guard(landedAt, prey, this.#setup.battle.fighters.length);
    }
    if (isOpened) {
      devices.parts += PARTS_IN_A_DROP;
      this.#isStale = true;
    }
  }

  /** Puts up the sandbags around all positions, once everybody has the world before them in which they belong. */
  #fortify(): void {
    if (this.#isFortified) {
      return;
    }
    this.#isFortified = true;
    const { battle } = this.#setup;
    const { world } = battle.stage;
    const blocks = positionsOn(battle.stage.map.id).flatMap(({ at: middle, sandbags }) => {
      const top = groundedAt(world, middle)[1] + WALL_METRES;
      const wall = sandbags.flatMap(({ at, yaw }) => sandbagWall(world, groundedAt(world, at), yaw));
      return wall.filter(({ place }) => place[1] * BLOCK_METRES < top);
    });
    battle.change(blocks);
  }

  /** What the dead know of people now. */
  #listen(): Prey[] {
    const { battle } = this.#setup;
    const { senses } = this.#field;
    return battle.fighters
      .filter(({ isAlive, isDown }) => isAlive && !isDown)
      .map((fighter) => {
        senses.listen(fighter, battle.tick);
        return senses.preyOf(fighter, battle.tick);
      });
  }

  #letThemAct(prey: readonly Prey[]): void {
    const { battle } = this.#setup;
    const { horde, muster, mischief } = this.#field;
    mischief.force = muster.blow / FIRST_BLOW;
    const { blows, deeds, stuck, scorched } = horde.step(prey);
    for (const { zombie, culpritId, damage } of scorched) {
      const victimId = FIRST_FOE_ID + zombie.id;
      const shooter = { id: culpritId, team: null, tankId: null };
      const wound = { from: zombie.feet, means: KillMeans.shot, weapon: null, part: null };
      battle.injure({ shooter, victimId, damage, ...wound });
    }
    for (const blow of blows) {
      this.#land(blow);
    }
    for (const deed of deeds) {
      this.#commit(deed);
    }
    for (const zombie of stuck) {
      this.#lose(zombie, FallMeans.gone);
      muster.recall();
    }
    mischief.step(battle.fighters);
  }

  #land({ zombie, preyId }: Blow): void {
    const { battle } = this.#setup;
    battle.injure({
      shooter: { id: FIRST_FOE_ID + zombie.id, team: null, tankId: null },
      from: zombie.feet,
      victimId: preyId,
      damage: this.#field.muster.blow * ZOMBIE_TRAITS[zombie.kind].force,
      means: KillMeans.mauled,
      weapon: null,
      part: null,
    });
    // A crowd would never let go of somebody whom nobody else can cut free.
    if (battle.fighters.length > 1) {
      battle.fighters.find(({ id }) => id === preyId)?.slow();
    }
  }

  #commit(deed: Deed): void {
    const { muster, mischief } = this.#field;
    if (deed.kind === DeedKind.summon) {
      muster.call(deed.zombie.feet, this.#setup.battle.fighters.length);
      mischief.excite(deed.zombie);
    } else if (deed.kind !== DeedKind.omen) {
      mischief.commit(deed);
    }
  }

  /** The position is lost that nobody is at for too long while the dead are about. */
  #watchPosition(): void {
    const before = this.#overrunShare;
    const isHeld = this.#setup.battle.fighters.some(({ isAlive, soldier }) => {
      return isAlive && isAtPosition(this.#position, soldier.body.feet);
    });
    const isCalm = this.#phase !== StandPhase.push;
    this.#overrunTicks = isHeld || isCalm ? Math.max(0, this.#overrunTicks - WINS_BACK) : this.#overrunTicks + 1;
    this.#isStale ||= before !== this.#overrunShare;
  }

  #goOn(prey: readonly Prey[]): void {
    const { horde, muster } = this.#field;
    const { tick } = this.#setup.battle;
    switch (this.#phase) {
      case StandPhase.preparation:
        horde.scout(prey);
        muster.begin(this.#setup.battle.fighters.length);
        this.#enter(StandPhase.push, tick + this.#field.push.ticks);
        break;
      case StandPhase.push:
        this.#choose();
        break;
      case StandPhase.crossroads:
        this.#decide();
        break;
      case StandPhase.march:
        this.#arrive();
        break;
      case StandPhase.lost:
      case StandPhase.dawn:
        break;
    }
  }

  /** The position has held. Whoever was down or dead is back and can say where to go from here. */
  #choose(): void {
    const { muster, aid, crossroads, rucksacks, past } = this.#field;
    const { battle, random } = this.#setup;
    this.#held = this.#push;
    muster.end();
    aid.relieve(FULL_HEALTH);
    crossroads.open(drawChoices({ map: battle.stage.map.id, push: this.#push, past }, random));
    rucksacks.offer(battle.fighters, random);
    this.#enter(StandPhase.crossroads, battle.tick + STAND_TICKS.crossroads);
  }

  #decide(): void {
    this.#field.rucksacks.settle(this.#setup.battle.fighters, this.#setup.random);
    const choice = this.#field.crossroads.close(this.#playerIds, this.#setup.random);
    if (choice === undefined || choice.goal === null) {
      this.#end(StandPhase.dawn);
    } else {
      this.#moveOn(choice.goal, choice);
    }
  }

  /** The position is given up, and everybody leaves for that one. */
  #moveOn(goal: number, { condition, boxes }: StandChoice): void {
    const { muster, arrivals, supplies, caches } = this.#field;
    const { battle } = this.#setup;
    const before = this.#position.at;
    this.#push += 1;
    this.#field.past = [...this.#field.past, goal];
    this.#field.condition = condition;
    const { at } = this.#position;
    muster.pursue(at);
    caches.clear();
    const along = CACHES.between + Math.floor(boxes / 2);
    const shares = Array.from({ length: along }, (_, index) => (index + 1.5) / (along + 2));
    caches.scatter(
      shares.map((share) => between(before, at, share)),
      CACHES.aside,
    );
    caches.scatter(Array<FlatPlace>(CACHES.around + Math.ceil(boxes / 2)).fill(at), CACHES.near);
    const place = arrivals.landingAt(between(before, at, 0.5), DROP_METRES);
    if (place !== null) {
      supplies.send(place);
    }
    this.#enter(StandPhase.march, battle.tick + marchTicks(metresBetween(before, at)));
  }

  /** Whoever was quick on the way has more time to prepare. */
  #arrive(): void {
    const { muster, aid, arrivals, ways, devices, condition } = this.#field;
    arrivals.focus = this.#position.at;
    ways.lead(this.#position);
    this.#field.push = drawPush(this.#push, condition, this.#setup.random);
    muster.plan(this.#field.push);
    devices.leaveBehind(this.#position.at);
    this.#setup.battle.startFrom(this.#position.start);
    aid.relieve(FULL_HEALTH);
    this.#enter(StandPhase.preparation, this.#endsAt + STAND_TICKS.preparation);
  }

  #end(phase: typeof StandPhase.lost | typeof StandPhase.dawn): void {
    const { battle } = this.#setup;
    this.#field.muster.end();
    if (phase === StandPhase.dawn) {
      for (const zombie of Array.from(this.#field.horde.zombies)) {
        this.#lose(zombie, FallMeans.shot);
      }
    }
    battle.finish();
    this.#enter(phase, battle.standings.endsAt);
  }

  #enter(phase: StandPhase, endsAt: number): void {
    this.#phase = phase;
    this.#endsAt = endsAt;
    this.#isStale = true;
  }

  /** One of them comes to its end without anybody's help. */
  #lose(zombie: Zombie, means: FallMeans): void {
    this.#field.horde.remove(zombie.id);
    this.#tellFall(zombie, means, zombie.yaw);
  }

  #tellFall({ id }: Zombie, means: FallMeans, yaw: number): void {
    this.#setup.events.fell({ tick: this.#setup.battle.tick, zombieId: id, means, yaw });
  }
}

/** A new beginning at any position but `last`. */
function opened({ battle, random }: StandSetup, last: number | null): Field {
  const { map, world } = battle.stage;
  const positions = positionsOn(map.id);
  const numbers = Array.from(positions.keys()).filter((one) => one !== last);
  const number = numbers[Math.floor(random() * numbers.length)] ?? 0;
  const first = positionOn(map.id, number);
  battle.startFrom(first.start);
  const grid = new HordeGrid(world, groundsOf(positions));
  const ways = new Approaches(grid, first, random);
  const horde = new Horde(world, grid, random, { ways, chase: CHASE_METRES, isPack: true });
  const arrivals = new Arrivals(world, grid, horde, first.at, random);
  const rucksacks = new Rucksacks();
  const caches = new Caches(arrivals, rucksacks);
  caches.scatter(Array<FlatPlace>(CACHES.around).fill(first.at), CACHES.near);
  const push = drawPush(1, Condition.none, random);
  return {
    ...{ past: [number], condition: Condition.none, push, crossroads: new Crossroads(), rucksacks },
    ...{ grid, ways, horde, arrivals, caches },
    devices: new Devices(battle, horde, rucksacks, FIRST_PARTS),
    supplies: new Supplies(battle),
    muster: new Muster(horde, arrivals, push, random),
    mischief: new Mischief(battle, horde, random),
    aid: new Aid(battle, rucksacks),
    senses: new Senses(),
  };
}

function between([x, z]: FlatPlace, [toX, toZ]: FlatPlace, share: number): FlatPlace {
  return [x + (toX - x) * share, z + (toZ - z) * share];
}
