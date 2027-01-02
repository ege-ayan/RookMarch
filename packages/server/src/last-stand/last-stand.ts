import { sandbagWall } from "@rookmarch/shared/building/sandbags";
import { FULL_HEALTH } from "@rookmarch/shared/combat/soldier";
import { DEVICE_KINDS, type DeviceKind } from "@rookmarch/shared/last-stand/devices";
import {
  groundsOf,
  isAtPosition,
  positionOn,
  routeOn,
  type StandPosition,
  spotsOn,
} from "@rookmarch/shared/last-stand/positions";
import { LAST_PUSH, NIGHT_TICKS, pushAt, STAND_TICKS } from "@rookmarch/shared/last-stand/pushes";
import { StandPhase, type StandState } from "@rookmarch/shared/last-stand/stand-state";
import type { FlatPlace } from "@rookmarch/shared/maps/game-map";
import { groundedAt } from "@rookmarch/shared/maps/stage";
import { effectOf } from "@rookmarch/shared/night/afflictions";
import { ZOMBIE_TRAITS } from "@rookmarch/shared/night/zombie-traits";
import type { Purchase } from "@rookmarch/shared/protocol/client-message";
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
import { Devices } from "./devices.ts";
import { Muster } from "./muster.ts";
import { PARTS_IN_A_DROP, Supplies } from "./supplies.ts";

export type StandEvents = { fell: (news: FallNews) => void };
export type StandSetup = { battle: Battle; random: Random; events: StandEvents };

/** The position is told to be overrun in so many steps, so that not every tick is news. */
const OVERRUN_STEPS = 40;
/** Whoever is at the position wins back lost time at this share of the speed. */
const WINS_BACK = 0.5;

/** From so far on the dead walk straight at somebody. */
const CHASE_METRES = 13;

/** What people have to build with at first. */
const FIRST_PARTS = 5;
/** How many boxes of parts lie around each position and along the way between two, and how far off, in metres. */
const CACHES = { around: 5, between: 6, near: { from: 13, to: 36 }, aside: { from: 2, to: 20 } } as const;
/** No sandbag lies higher above the middle of a position, as some would stand on top of what is there already. */
const WALL_METRES = 1.5;
/** Supplies come down about half way to the next position, and no further from there than this, in metres. */
const DROP_METRES = 18;
/** Whoever of the dead is left behind this far does not come after people any more, in metres. */
const LEFT_BEHIND = { metres: 80, every: TICKS_PER_SECOND } as const;

/** Everything that is new in every match. */
type Field = {
  route: readonly StandPosition[];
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

/** People hold one position after the other against a horde, until the sun rises. */
export class LastStand implements Foes {
  /** Nobody is ever spared. */
  readonly areAllSafe = false;
  readonly ownsFires = false;
  readonly #setup: StandSetup;
  #field: Field;
  #phase: StandPhase = StandPhase.preparation;
  /** The position that is held, or to which everybody is going. */
  #leg = 0;
  #push = 1;
  #endsAt: number;
  #dawnAt: number;
  /** For how many ticks nobody has been at the position. */
  #overrunTicks = 0;
  #isFortified = false;
  #isStale = true;
  /** What everybody was told last. */
  #state: StandState | null = null;

  constructor(setup: StandSetup) {
    const { battle } = setup;
    this.#setup = setup;
    this.#field = opened(setup);
    this.#endsAt = battle.tick + STAND_TICKS.preparation;
    this.#dawnAt = battle.tick + NIGHT_TICKS;
    battle.invite(this);
  }

  /** The very same object until something changes. */
  get state(): StandState {
    if (this.#state === null || this.#isStale) {
      const { muster, aid, supplies, caches, devices } = this.#field;
      const { untilRush } = muster;
      this.#state = {
        ...{ phase: this.#phase, leg: this.#leg, push: this.#push, endsAt: this.#endsAt, dawnAt: this.#dawnAt },
        ...{ bearings: muster.bearings, rushes: muster.rushes, drop: supplies.drop },
        ...{ parts: devices.parts, caches: caches.places, devices: devices.all },
        rushAt: untilRush === null ? 0 : this.#setup.battle.tick + untilRush,
        overrun: this.#overrunShare,
        defenders: aid.defenders,
      };
      this.#isStale = false;
    }
    return this.#state;
  }

  get poses(): ZombiePose[] {
    return posesOf(this.#field.horde);
  }

  get targets(): Combatant[] {
    return [...targetsOf(this.#field.horde), ...this.#field.devices.targets];
  }

  get #position(): StandPosition {
    return positionOn(this.#setup.battle.stage.map.id, this.#leg);
  }

  get #overrunShare(): number {
    return Math.ceil((this.#overrunTicks / STAND_TICKS.overrun) * OVERRUN_STEPS) / OVERRUN_STEPS;
  }

  /** The next night begins, in a world that is whole again. */
  restart(): void {
    const { tick } = this.#setup.battle;
    this.#field = opened(this.#setup);
    this.#push = 1;
    this.#leg = 0;
    this.#overrunTicks = 0;
    this.#isFortified = false;
    this.#dawnAt = tick + NIGHT_TICKS;
    this.#enter(StandPhase.preparation, tick + STAND_TICKS.preparation);
  }

  equip(fighter: Fighter): void {
    fighter.respawnsByItself = true;
    this.#isStale = true;
  }

  /** Nobody dies at once: they go down first. */
  saves(victim: Fighter): boolean {
    this.#field.aid.layDown(victim);
    this.#isStale = true;
    return true;
  }

  /** Somebody wants to set something up at a spot. */
  build(builder: Fighter, { store: spot, offer }: Purchase): void {
    const kind: DeviceKind | undefined = DEVICE_KINDS[offer];
    if (kind !== undefined && !this.#setup.battle.standings.isOver) {
      this.#isStale = this.#field.devices.build(builder, spot, kind) || this.#isStale;
    }
  }

  injured(injury: Injury): HitNews | null {
    const { horde, aid, devices } = this.#field;
    if (devices.hit(injury)) {
      this.#isStale = true;
      return null;
    }
    const { shooter, from, victimId, damage, means, part, weapon } = injury;
    const zombie = horde.find(victimId - FIRST_FOE_ID);
    if (zombie === undefined) {
      return null;
    }
    const { isKill, isBlocked } = horde.strike(zombie, { part, damage });
    const [wayX, wayZ] = [zombie.feet[0] - from[0], zombie.feet[2] - from[2]];
    if (isKill) {
      this.#tellFall(zombie, fallMeansOf(means), Math.atan2(-wayX, -wayZ));
      const killer = this.#setup.battle.fighters.find(({ id }) => id === shooter.id);
      if (killer?.isDown === true) {
        aid.killed(killer);
        this.#isStale = true;
      }
    } else {
      const metres = Math.max(0.01, Math.hypot(wayX, wayZ));
      const towards = [wayX / metres, wayZ / metres] as const;
      horde.afflict(zombie, effectOf(weapon), { culpritId: shooter.id, commonHealth: horde.commonHealth, towards });
    }
    return { part: isBlocked ? hitPartOf(null) : hitPartOf(part), isKill, damage };
  }

  landed(): void {
    // What people throw does nothing here that it does not do in any battle.
  }

  groundChanged(blocks: readonly Block[]): void {
    this.#field.grid.resurvey(blocks.map(({ place }) => place));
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
    } else if (battle.tick >= this.#endsAt || this.#hasArrived) {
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
    const blocks = this.#field.route.flatMap(({ at: middle, sandbags }) => {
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
    mischief.force = muster.blow / pushAt(1).blow;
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
        muster.begin();
        this.#enter(StandPhase.push, tick + pushAt(this.#push).ticks);
        break;
      case StandPhase.push:
        if (this.#push === LAST_PUSH) {
          this.#end(StandPhase.dawn);
        } else {
          this.#moveOn();
        }
        break;
      case StandPhase.march:
        this.#arrive();
        break;
      case StandPhase.lost:
      case StandPhase.dawn:
        break;
    }
  }

  /** The position is given up. Whoever was down or dead is back for the way to the next one. */
  #moveOn(): void {
    const { muster, aid, arrivals, supplies } = this.#field;
    const before = this.#position.at;
    this.#leg += 1;
    this.#push += 1;
    const { at } = this.#position;
    muster.end();
    muster.pursue(at);
    aid.relieve(FULL_HEALTH);
    const place = arrivals.landingAt(between(before, at, 0.5), DROP_METRES);
    if (place !== null) {
      supplies.send(place);
    }
    this.#enter(StandPhase.march, this.#setup.battle.tick + STAND_TICKS.march);
  }

  /** Whoever was quick on the way has more time to prepare. */
  #arrive(): void {
    const { muster, aid, arrivals, ways } = this.#field;
    arrivals.focus = this.#position.at;
    ways.lead(this.#position);
    muster.plan(this.#push);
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

function opened({ battle, random }: StandSetup): Field {
  const { map, world } = battle.stage;
  const route = routeOn(map.id);
  const first = positionOn(map.id, 0);
  const grid = new HordeGrid(world, groundsOf(route));
  const ways = new Approaches(grid, first, random);
  const horde = new Horde(world, grid, random, { ways, chase: CHASE_METRES, isPack: true });
  const arrivals = new Arrivals(world, grid, horde, first.at, random);
  const caches = new Caches(arrivals);
  for (const [leg, { at }] of route.entries()) {
    caches.scatter(Array<FlatPlace>(CACHES.around).fill(at), CACHES.near);
    const next = route[leg + 1]?.at;
    if (next !== undefined) {
      const shares = Array.from({ length: CACHES.between }, (_, index) => (index + 1.5) / (CACHES.between + 2));
      caches.scatter(
        shares.map((share) => between(at, next, share)),
        CACHES.aside,
      );
    }
  }
  return {
    ...{ route, grid, ways, horde, arrivals, caches },
    devices: new Devices(battle, horde, spotsOn(map.id), FIRST_PARTS),
    supplies: new Supplies(battle),
    muster: new Muster(horde, arrivals, random),
    mischief: new Mischief(battle, horde, random),
    aid: new Aid(battle),
    senses: new Senses(),
  };
}

function between([x, z]: FlatPlace, [toX, toZ]: FlatPlace, share: number): FlatPlace {
  return [x + (toX - x) * share, z + (toZ - z) * share];
}
