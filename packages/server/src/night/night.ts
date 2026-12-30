import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { Boon } from "@rookmarch/shared/night/boons";
import { Drink, hasDrink } from "@rookmarch/shared/night/drinks";
import { FIRST_ARMS } from "@rookmarch/shared/night/first-arms";
import { NightPhase, type NightState, ToyKind } from "@rookmarch/shared/night/night-state";
import { FALSE_DAWN_TICKS, Omen } from "@rookmarch/shared/night/omens";
import { actOf, DAWN_WAVE, firstWaveOf, WAVES_PER_ACT } from "@rookmarch/shared/night/waves";
import { isHeavy, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { extrasOf } from "@rookmarch/shared/night/zombie-traits";
import { FallMeans, type ZombiePose } from "@rookmarch/shared/protocol/night-messages";
import type { HitNews } from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Block } from "@rookmarch/shared/world/voxel-world";

import { FIRST_FOE_ID, type Foes } from "../match/battle.ts";
import type { Fighter } from "../match/fighter.ts";
import type { Burst, Combatant, Injury } from "../match/projectiles.ts";
import { Attacks } from "./attacks.ts";
import { Blessings } from "./blessings.ts";
import { Care, HELP_TICKS } from "./care.ts";
import type { Prey } from "./horde.ts";
import { Shift, type ShiftSetup } from "./shift.ts";
import { type Purchase, Shop } from "./shop.ts";
import { Wounds } from "./wounds.ts";
import { afflictionsOf, sizeOf } from "./zombie.ts";

const REST_TICKS = {
  first: TICKS_PER_SECOND * 12,
  /** Whoever begins late in the night has a purse full of points, and nothing yet. */
  late: TICKS_PER_SECOND * 45,
  between: TICKS_PER_SECOND * 10,
  /** After one of the great ones. */
  afterAct: TICKS_PER_SECOND * 25,
} as const;

/** One night, and everything that goes on in it. */
type Hotel = { shift: Shift; wounds: Wounds; shop: Shop; care: Care; blessings: Blessings; attacks: Attacks };

/** One night after the other: waves of the dead, and what becomes of the people. */
export class Night implements Foes {
  readonly #setup: ShiftSetup;
  /** The first wave of a night, unless people have got further before. */
  readonly #firstWave: number;
  #hotel: Hotel;
  #phase: NightPhase = NightPhase.rest;
  #beganAt = 0;
  #endsAt: number;
  /** What everybody was told last. */
  #state: NightState | null = null;

  /** The night begins with its act of that number. */
  constructor(setup: ShiftSetup, act = 1) {
    this.#setup = setup;
    this.#firstWave = firstWaveOf(act);
    this.#hotel = opened(setup, this.#firstWave);
    this.#endsAt = setup.battle.tick + firstRest(this.#firstWave);
    setup.battle.invite(this);
  }

  /** The very same object until something changes. */
  get state(): NightState {
    if (this.#state === null || this.#hotel.shift.isStale) {
      this.#state = this.#tell();
      this.#hotel.shift.isStale = false;
    }
    return this.#state;
  }

  #tell(): NightState {
    const { shift } = this.#hotel;
    const { battle, boons, director, doors, gifts, horde, machines, mischief, omens, toys, wave } = shift;
    return {
      phase: this.#phase,
      wave,
      endsAt: this.#endsAt,
      left: this.#phase === NightPhase.wave ? director.left : 0,
      omen: omens.now,
      survivors: battle.fighters.map((fighter) => shift.personOf(fighter.id).asTold(fighter, HELP_TICKS)),
      heavies: Array.from(horde.zombies)
        .filter(({ kind }) => isHeavy(kind))
        .map(({ kind, health, fullHealth }) => ({ kind, share: Math.max(0, health / fullHealth) })),
      puddles: mischief.puddles,
      toys: toys.all,
      gifts: gifts.all,
      boons: Array.from(boons, ([kind, until]) => ({ kind, until })),
      doors: doors.missing(battle.fighters.length),
      engines: machines.states,
    };
  }

  get areAllSafe(): boolean {
    return this.#hotel.shift.boons.has(Boon.ironSkin);
  }

  get poses(): ZombiePose[] {
    return Array.from(this.#hotel.shift.horde.zombies, (zombie) => {
      const { id, kind, feet, yaw, action, hasHelmet, hasLegs } = zombie;
      return { id, kind, feet, yaw, action, hasHelmet, hasLegs, afflictions: afflictionsOf(zombie) };
    });
  }

  get targets(): Combatant[] {
    return Array.from(this.#hotel.shift.horde.zombies, (zombie) => {
      const { id, kind, feet, yaw, hasLegs, hasHelmet } = zombie;
      const shape = {
        isCrouched: !hasLegs || kind === ZombieKind.creeper,
        size: sizeOf(zombie),
        extras: extrasOf(kind, hasHelmet),
      };
      return { id: FIRST_FOE_ID + id, team: null, feet, yaw, isSheltered: false, ...shape };
    });
  }

  /** The next night begins, in a hotel that is whole again. Whoever has lost goes on from the act in which they did. */
  restart(): void {
    const { wave } = this.#hotel.shift;
    const first = this.#phase === NightPhase.lost ? firstWaveOf(actOf(wave)) : this.#firstWave;
    this.#hotel = opened(this.#setup, first);
    this.#enter(NightPhase.rest, this.#setup.battle.tick + firstRest(first));
  }

  equip(fighter: Fighter): void {
    fighter.strip({ second: FIRST_ARMS.pistols[fighter.team], blade: FIRST_ARMS.blade }, FIRST_ARMS.thrown);
    this.#hotel.shift.isStale = true;
  }

  /** Nobody dies at once: they go down first. */
  saves(victim: Fighter): boolean {
    const { shift, wounds } = this.#hotel;
    const { battle } = shift;
    shift.personOf(victim.id).goDown(victim, battle.tick, battle.fighters.length === 1);
    victim.goDown(FIRST_ARMS.pistols[victim.team]);
    if (hasDrink(victim.soldier.drinks, Drink.lastWord)) {
      wounds.speakLastWord(victim);
    }
    shift.isStale = true;
    return true;
  }

  injured(injury: Injury): HitNews | null {
    return this.#hotel.wounds.injured(injury);
  }

  /** Something that was thrown has come to its end. */
  landed({ shooter, weapon, place }: Burst): void {
    const { grid, mischief, toys } = this.#hotel.shift;
    if (weapon === Weapon.molotov) {
      const [x, , z] = place;
      mischief.ignite([x, grid.heightOf(grid.nodeNear(place)), z], shooter.id);
    } else if (weapon === Weapon.alarmClock) {
      toys.begin(ToyKind.alarmClock, place, shooter);
    } else if (weapon === Weapon.snowGlobe) {
      toys.begin(ToyKind.snowGlobe, place, shooter);
    } else {
      return;
    }
    this.#hotel.shift.isStale = true;
  }

  sell(customer: Fighter, purchase: Purchase): void {
    this.#hotel.shop.sell(customer, purchase, this.state);
  }

  groundChanged(blocks: readonly Block[]): void {
    this.#hotel.shift.grid.resurvey(blocks.map(({ place }) => place));
  }

  step(): void {
    const { shift, shop, care, blessings, attacks } = this.#hotel;
    const { battle } = shift;
    if (battle.fighters.length === 0 || battle.standings.isOver) {
      return;
    }
    shop.openDoors();
    const prey = this.#listen();
    attacks.step(prey);
    blessings.step();
    care.step();
    shift.isStale ||= shift.omens.step(battle.tick);
    if (!care.hasHope) {
      this.#end(NightPhase.lost);
    } else if (this.#phase === NightPhase.wave) {
      this.#goOn(prey);
    } else if (battle.tick >= this.#endsAt) {
      this.#beginWave(prey);
    }
  }

  /** What the dead know of people now. */
  #listen(): Prey[] {
    const { shift, wounds } = this.#hotel;
    const { senses, battle, standing } = shift;
    return standing.map((fighter) => {
      const isLoading = senses.listen(fighter, battle.tick);
      if (isLoading && hasDrink(fighter.soldier.drinks, Drink.blueBlazer)) {
        wounds.blaze(fighter);
      }
      return senses.preyOf(fighter, battle.tick);
    });
  }

  #beginWave(prey: readonly Prey[]): void {
    const { horde, director, wave, battle } = this.#hotel.shift;
    horde.scout(prey);
    director.begin(wave, battle.fighters.length);
    this.#beganAt = battle.tick;
    this.#enter(NightPhase.wave, 0);
  }

  #goOn(prey: readonly Prey[]): void {
    const { shift, care } = this.#hotel;
    const { battle, current, director, machines, omens } = shift;
    const { fuseBlowsAfter } = current;
    if (fuseBlowsAfter !== undefined && battle.tick - this.#beganAt === fuseBlowsAfter * TICKS_PER_SECOND) {
      omens.blowFuse();
      machines.blowFuse();
      shift.isStale = true;
    }
    const { hasLarge, hasFalseDawn, lost } = director.step(prey, battle.tick);
    for (const zombie of lost) {
      shift.lose(zombie, FallMeans.gone);
      director.recall(zombie);
    }
    if (hasFalseDawn) {
      omens.show(Omen.falseDawn, battle.tick + FALSE_DAWN_TICKS);
    }
    shift.isStale ||= hasLarge || hasFalseDawn;
    if (director.isOver) {
      care.payOff();
      this.#finishWave();
    }
  }

  #finishWave(): void {
    const { shift } = this.#hotel;
    shift.omens.clear();
    if (shift.wave === DAWN_WAVE) {
      this.#end(NightPhase.dawn);
    } else {
      const isActOver = shift.wave % WAVES_PER_ACT === 0;
      shift.wave += 1;
      this.#enter(NightPhase.rest, shift.battle.tick + (isActOver ? REST_TICKS.afterAct : REST_TICKS.between));
    }
  }

  #end(phase: NightPhase): void {
    const { battle } = this.#setup;
    battle.finish();
    this.#enter(phase, battle.standings.endsAt);
  }

  #enter(phase: NightPhase, endsAt: number): void {
    this.#phase = phase;
    this.#endsAt = endsAt;
    this.#hotel.shift.isStale = true;
  }
}

function opened(setup: ShiftSetup, wave: number): Hotel {
  const shift = new Shift(setup, wave);
  const [wounds, shop] = [new Wounds(shift), new Shop(shift)];
  const [care, blessings] = [new Care(shift), new Blessings(shift, shop)];
  return { shift, wounds, shop, care, blessings, attacks: new Attacks(shift, wounds) };
}

/** How long it takes until the first wave of a night, whichever that is. */
function firstRest(wave: number): number {
  return wave === 1 ? REST_TICKS.first : REST_TICKS.late;
}
