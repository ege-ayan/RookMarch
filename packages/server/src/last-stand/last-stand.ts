import { sandbagWall } from "@rookmarch/shared/building/sandbags";
import { FULL_HEALTH } from "@rookmarch/shared/combat/soldier";
import { groundsOf, isAtPosition, positionOn, type StandPosition } from "@rookmarch/shared/last-stand/positions";
import { LAST_PUSH, NIGHT_TICKS, pushAt, STAND_TICKS } from "@rookmarch/shared/last-stand/pushes";
import { StandPhase, type StandState } from "@rookmarch/shared/last-stand/stand-state";
import { groundedAt } from "@rookmarch/shared/maps/stage";
import { effectOf } from "@rookmarch/shared/night/afflictions";
import { ZOMBIE_TRAITS } from "@rookmarch/shared/night/zombie-traits";
import { FallMeans, type FallNews, type ZombiePose } from "@rookmarch/shared/protocol/night-messages";
import { type HitNews, KillMeans } from "@rookmarch/shared/protocol/server-message";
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
import { Muster } from "./muster.ts";
import { Supplies } from "./supplies.ts";

export type StandEvents = { fell: (news: FallNews) => void };
export type StandSetup = { battle: Battle; random: Random; events: StandEvents };

/** The position is told to be overrun in so many steps, so that not every tick is news. */
const OVERRUN_STEPS = 40;
/** Whoever is at the position wins back lost time at this share of the speed. */
const WINS_BACK = 0.5;

/** From so far on the dead walk straight at somebody. */
const CHASE_METRES = 13;

/** Everything that is new in every match. */
type Field = {
  position: StandPosition;
  grid: HordeGrid;
  horde: Horde;
  muster: Muster;
  mischief: Mischief;
  aid: Aid;
  senses: Senses;
  arrivals: Arrivals;
  supplies: Supplies;
  /** The sandbags around the position, null before they stand for the first time. */
  wall: readonly Block[] | null;
};

/** People hold a position against a horde, push after push, until the sun rises. */
export class LastStand implements Foes {
  /** Nobody is ever spared. */
  readonly areAllSafe = false;
  readonly ownsFires = false;
  readonly #setup: StandSetup;
  #field: Field;
  #phase: StandPhase = StandPhase.preparation;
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
      const { muster, aid, supplies } = this.#field;
      const { untilRush } = muster;
      this.#state = {
        ...{ phase: this.#phase, push: this.#push, endsAt: this.#endsAt, dawnAt: this.#dawnAt },
        ...{ bearings: muster.bearings, rushes: muster.rushes, drop: supplies.drop },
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
    return targetsOf(this.#field.horde);
  }

  get #overrunShare(): number {
    return Math.ceil((this.#overrunTicks / STAND_TICKS.overrun) * OVERRUN_STEPS) / OVERRUN_STEPS;
  }

  /** The next night begins, in a world that is whole again. */
  restart(): void {
    const { tick } = this.#setup.battle;
    this.#field = opened(this.#setup);
    this.#push = 1;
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

  injured({ shooter, from, victimId, damage, means, part, weapon }: Injury): HitNews | null {
    const { horde, aid } = this.#field;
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
    const { muster, aid } = this.#field;
    if (battle.fighters.length === 0 || battle.standings.isOver) {
      return;
    }
    this.#fortify();
    const prey = this.#listen();
    this.#letThemAct(prey);
    const isRushing = muster.step(prey, battle.fighters.length);
    this.#isStale = aid.step() || isRushing || this.#isStale;
    this.#bringSupplies(prey);
    this.#watchPosition();
    if (!aid.hasHope || this.#overrunTicks >= STAND_TICKS.overrun) {
      this.#end(StandPhase.lost);
    } else if (battle.tick >= this.#endsAt) {
      this.#goOn(prey);
    }
  }

  /** Whoever opens the box gets ammunition for everybody, and the wall around the position stands again. */
  #bringSupplies(prey: readonly Prey[]): void {
    const { supplies, muster } = this.#field;
    const { landedAt, isOpened } = supplies.step();
    if (landedAt !== null) {
      muster.guard(landedAt, prey, this.#setup.battle.fighters.length);
    }
    if (isOpened) {
      this.#isFortified = false;
      this.#isStale = true;
    }
  }

  /** Puts up the sandbags around the position, once everybody has the world before them in which they belong. */
  #fortify(): void {
    if (this.#isFortified) {
      return;
    }
    this.#isFortified = true;
    const { battle } = this.#setup;
    const { world } = battle.stage;
    const { position } = this.#field;
    // Worked out while the ground is whole, or new bags would be piled upon the old ones.
    this.#field.wall ??= position.sandbags.flatMap(({ at, yaw }) => sandbagWall(world, groundedAt(world, at), yaw));
    battle.change(this.#field.wall.filter(({ place: [x, y, z] }) => !world.isSolidAt(x, y, z)));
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
      return isAlive && isAtPosition(this.#field.position, soldier.body.feet);
    });
    const isCalm = this.#phase === StandPhase.preparation;
    this.#overrunTicks = isHeld || isCalm ? Math.max(0, this.#overrunTicks - WINS_BACK) : this.#overrunTicks + 1;
    this.#isStale ||= before !== this.#overrunShare;
  }

  #goOn(prey: readonly Prey[]): void {
    const { horde, muster, aid, arrivals, supplies } = this.#field;
    const { tick } = this.#setup.battle;
    if (this.#phase !== StandPhase.push) {
      horde.scout(prey);
      muster.begin();
      this.#enter(StandPhase.push, tick + STAND_TICKS.push);
    } else if (this.#push === LAST_PUSH) {
      this.#end(StandPhase.dawn);
    } else {
      const place = arrivals.dropPlace();
      if (place !== null) {
        supplies.send(place, this.#push);
      }
      this.#push += 1;
      muster.end();
      muster.plan(this.#push);
      aid.relieve(FULL_HEALTH);
      this.#enter(StandPhase.breather, tick + STAND_TICKS.breather);
    }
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
  const position = positionOn(map.id);
  const grid = new HordeGrid(world, groundsOf(position));
  const ways = new Approaches(grid, position, random);
  const horde = new Horde(world, grid, random, { ways, chase: CHASE_METRES, isPack: true });
  const arrivals = new Arrivals(world, grid, horde, position, random);
  return {
    ...{ position, grid, horde, arrivals },
    supplies: new Supplies(battle),
    wall: null,
    muster: new Muster(horde, arrivals, random),
    mischief: new Mischief(battle, horde, random),
    aid: new Aid(battle),
    senses: new Senses(),
  };
}
