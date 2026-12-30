import type { Breach } from "@rookmarch/shared/maps/game-map";
import type { Position } from "@rookmarch/shared/movement/collision";
import { FALSE_DAWN_TICKS } from "@rookmarch/shared/night/omens";
import {
  bossOf,
  comesFor,
  mostAtOnce,
  playerFactor,
  specialsOf,
  type WavePlan,
  waveAt,
} from "@rookmarch/shared/night/waves";
import { type Boss, isBoss, isHeavy, isSpecial, lurks, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import type { Random } from "../bots/aim.ts";
import { Breaches } from "./breaches.ts";
import type { Horde, Prey } from "./horde.ts";
import { type HordeGrid, NOWHERE } from "./horde-grid.ts";
import type { Zombie } from "./zombie.ts";

/** A boss makes its entrance at once. One of the other large ones lets people get into the wave first. */
const HEAVY_TICKS = { boss: TICKS_PER_SECOND * 4, miniboss: TICKS_PER_SECOND * 14 } as const;
/** The special ones come evenly spread over the first of the wave, but never sooner after each other than this. */
const SPECIAL_TICKS = {
  first: TICKS_PER_SECOND * 5,
  least: TICKS_PER_SECOND * 2.5,
  span: TICKS_PER_SECOND * 45,
} as const;
/** Some come at once when a siren calls. */
const CALLED = { alone: 6, perPerson: 2 } as const;
/** With so few left they run, so that nobody has to look for the last one. */
const LAST_ONES = 4;
const LAST_PACE = 6;
/** Whoever is so many steps away for so long comes in again nearer to people. */
const FAR = { steps: 55, ticks: TICKS_PER_SECOND * 5 } as const;
const LOOKS_EVERY = TICKS_PER_SECOND / 2;
/** How far from somebody those wait that want to be found, in metres. */
const LURKING = { least: 9, more: 9 } as const;
/** Those that come up right beside people do so this far away, in metres. */
const AMBUSH = { least: 3.5, more: 4 } as const;
const HELMETS = { fromWave: 4, share: 0.2 } as const;
/** A share of the health of a colleague is what one has after a break. */
const SECOND_SHIFT_HEALTH = 0.6;

/** What a tick of the wave has brought. */
export type DirectorNews = {
  hasLarge: boolean;
  /** Those who have lost sight of people. They are sent in again. */
  lost: readonly Zombie[];
  /** Everything seems to be over. It is not. */
  hasFalseDawn: boolean;
};

/** Decides who of the dead of a wave comes, and when. Nobody has to wait for them, and they never come one by one. */
export class Director {
  readonly #grid: HordeGrid;
  readonly #horde: Horde;
  readonly #random: Random;
  readonly #breaches: Breaches;
  readonly #farTicks = new Map<number, number>();
  #wave = 1;
  #people = 1;
  #plan: WavePlan = waveAt(1);
  #boss: Boss | null = null;
  #ticks = 0;
  /** How many ordinary ones are still to come. */
  #commons = 0;
  #nextIn = 0;
  #specials: ZombieKind[] = [];
  #specialIn = 0;
  #specialEvery = 0;
  /** `health` is null for one that has not been up yet. */
  #heavies: { kind: ZombieKind; health: number | null }[] = [];
  #heavyIn = 0;
  #encore = 0;
  /** While people believe that they have won. */
  #pauseTicks = 0;
  /** Those who only have a break, and the tick at which it is over. */
  #breaks: { kind: ZombieKind; feet: Position; yaw: number; at: number }[] = [];

  constructor(breaches: readonly Breach[], grid: HordeGrid, horde: Horde, random: Random) {
    this.#grid = grid;
    this.#horde = horde;
    this.#random = random;
    this.#breaches = new Breaches(breaches, grid, horde, random);
  }

  /** How many are still to be laid to rest, as far as anybody can know. */
  get left(): number {
    const waiting = this.#boss === null ? this.#commons : 0;
    return waiting + this.#specials.length + this.#heavies.length + this.#breaks.length + this.#horde.size;
  }

  get isOver(): boolean {
    return this.left === 0 && this.#encore === 0;
  }

  begin(wave: number, people: number): void {
    const plan = waveAt(wave);
    const factor = playerFactor(people);
    this.#wave = wave;
    this.#people = people;
    this.#plan = plan;
    this.#ticks = 0;
    this.#boss = bossOf(wave);
    this.#commons = Math.round(plan.count * factor);
    this.#encore = Math.round((plan.encore ?? 0) * factor);
    this.#nextIn = 0;
    this.#pauseTicks = 0;
    this.#breaks = [];
    this.#specials = specialsOf(wave, people);
    this.#specialIn = SPECIAL_TICKS.first;
    this.#specialEvery = Math.max(SPECIAL_TICKS.least, SPECIAL_TICKS.span / Math.max(1, this.#specials.length));
    this.#heavies = plan.heavies.map((kind) => ({ kind, health: null }));
    this.#heavyIn = this.#boss === null ? HEAVY_TICKS.miniboss : HEAVY_TICKS.boss;
    this.#horde.commonHealth = plan.health;
    this.#farTicks.clear();
  }

  clear(): void {
    this.#commons = 0;
    this.#encore = 0;
    this.#specials = [];
    this.#heavies = [];
    this.#breaks = [];
  }

  /** Whoever a wave is fought against has fallen. Nobody else comes. */
  dismissAll(): void {
    this.clear();
    this.#boss = null;
  }

  /** One who got stuck comes again somewhere else. */
  recall({ kind, health }: Pick<Zombie, "kind" | "health">): void {
    if (isHeavy(kind)) {
      this.#heavies.push({ kind, health });
      this.#heavyIn = 0;
    } else if (isSpecial(kind)) {
      this.#specials.unshift(kind);
    } else if (this.#boss === null) {
      this.#commons += 1;
    }
  }

  /** A siren calls: more come than was planned, and right away. */
  summon(prey: readonly Prey[]): void {
    const count = CALLED.alone + CALLED.perPerson * (this.#people - 1);
    for (let index = 0; index < count; index += 1) {
      this.#welcome(this.#drawn(), prey);
    }
  }

  /** Some come up right where people are, whoever sees it. */
  ambush(count: number, of: ZombieKind, prey: readonly Prey[]): void {
    for (let index = 0; index < count; index += 1) {
      const victim = prey[index % prey.length];
      const metres = AMBUSH.least + this.#random() * AMBUSH.more;
      const feet = victim === undefined ? null : this.#horde.placeBeside(victim.feet, metres);
      if (feet !== null && comesFor(of, this.#people)) {
        this.#raise(of, feet, this.#random() * Math.PI * 2);
      }
    }
  }

  /** Somebody was in there. They come out where it stood. */
  unpack(count: number, of: ZombieKind, place: Position): void {
    for (let index = 0; index < count; index += 1) {
      this.#raise(of, this.#horde.placeBeside(place, 1) ?? place, index * 2);
    }
  }

  /** One only has a break, and goes on where it fell. */
  giveBreak({ kind, feet, yaw }: Zombie, at: number): void {
    this.#breaks.push({ kind, feet, yaw, at });
  }

  /** Lets a tick pass, in which some may come in. */
  step(prey: readonly Prey[], tick: number): DirectorNews {
    this.#ticks += 1;
    this.#endBreaks(tick);
    const hasFalseDawn = this.left === 0 && this.#encore > 0 && this.#pauseTicks === 0;
    if (hasFalseDawn) {
      this.#pauseTicks = FALSE_DAWN_TICKS;
    }
    if (this.#pauseTicks > 0) {
      this.#pauseTicks -= 1;
      this.#commons = this.#pauseTicks === 0 ? this.#encore : 0;
      this.#encore = this.#pauseTicks === 0 ? 0 : this.#encore;
      return { hasLarge: false, lost: [], hasFalseDawn };
    }
    if (prey.length === 0) {
      return { hasLarge: false, lost: [], hasFalseDawn };
    }
    this.#sendCommons(prey);
    this.#sendSpecial(prey);
    const hasLarge = this.#sendHeavy(prey);
    return { hasLarge, lost: this.#ticks % LOOKS_EVERY === 0 ? this.#findLost() : [], hasFalseDawn };
  }

  #sendCommons(prey: readonly Prey[]): void {
    this.#nextIn -= 1;
    const isEndless = this.#boss !== null && this.#isBossStanding();
    const isWanted = (this.#commons > 0 || isEndless) && this.#nextIn <= 0;
    if (!isWanted || this.#countCommons() >= mostAtOnce(this.#wave, this.#people)) {
      return;
    }
    if (this.#welcome(this.#drawn(), prey)) {
      this.#commons = Math.max(0, this.#commons - 1);
      // The first ones come almost at once, and from everywhere.
      const isOpening = this.#countCommons() < this.#plan.atOnce / 2 && !isEndless;
      const seconds = (this.#plan.every / Math.sqrt(playerFactor(this.#people))) * (isOpening ? 0.4 : 1);
      this.#nextIn = Math.round(seconds * TICKS_PER_SECOND * (0.6 + this.#random() * 0.8));
    }
  }

  #sendSpecial(prey: readonly Prey[]): void {
    this.#specialIn -= 1;
    const [next] = this.#specials;
    if (next === undefined || this.#specialIn > 0) {
      return;
    }
    const isIn = lurks(next) ? this.#hide(next, prey) : this.#welcome(next, prey);
    if (isIn) {
      this.#specials.shift();
      this.#specialIn = this.#specialEvery;
    }
  }

  #sendHeavy(prey: readonly Prey[]): boolean {
    this.#heavyIn -= 1;
    const [next] = this.#heavies;
    if (next === undefined || this.#heavyIn > 0 || !this.#welcome(next.kind, prey, next.health)) {
      return false;
    }
    this.#heavies.shift();
    this.#heavyIn = HEAVY_TICKS.miniboss;
    return true;
  }

  #isBossStanding(): boolean {
    return this.#heavies.length > 0 || Array.from(this.#horde.zombies).some(({ kind }) => isBoss(kind));
  }

  #countCommons(): number {
    return Array.from(this.#horde.zombies).filter(({ kind }) => !(isHeavy(kind) || lurks(kind))).length;
  }

  /** Lets one in where people are. False when there is no way in for it now. */
  #welcome(kind: ZombieKind, prey: readonly Prey[], health: number | null = null): boolean {
    const breach = this.#breaches.choose(prey, {
      comesInside: this.#plan.comesInside === true,
      isLarge: isHeavy(kind),
    });
    if (breach === null) {
      return false;
    }
    this.#raise(kind, breach.feet, breach.yaw, health);
    return true;
  }

  /** Puts one somewhere to be found, where nobody sees it come. */
  #hide(kind: ZombieKind, prey: readonly Prey[]): boolean {
    const victim = prey[Math.floor(this.#random() * prey.length)];
    const metres = LURKING.least + this.#random() * LURKING.more;
    const feet = victim === undefined ? null : this.#horde.placeBeside(victim.feet, metres);
    const steps = feet === null ? NOWHERE : this.#horde.stepsFrom(this.#grid.nodeAt(feet));
    const isGood = feet !== null && steps < FAR.steps && prey.every((one) => !this.#breaches.isSeen(feet, one));
    if (isGood) {
      this.#raise(kind, feet, this.#random() * Math.PI * 2);
    }
    return isGood;
  }

  #raise(kind: ZombieKind, feet: Position, yaw: number, health: number | null = null): void {
    const factor = isHeavy(kind) ? playerFactor(this.#people) : 1;
    const hasHelmet = kind === ZombieKind.runner && this.#wave >= HELMETS.fromWave && this.#random() < HELMETS.share;
    this.#horde.raise({ kind, feet, yaw, hasHelmet }, this.#plan.health * factor, health ?? undefined);
  }

  /** An ordinary one, of any of the kinds that this wave has. */
  #drawn(): ZombieKind {
    let lot = this.#random();
    const {
      runner = 0,
      creeper = 0,
      trencher = 0,
    } = {
      runner: this.#plan.mix[ZombieKind.runner],
      creeper: this.#plan.mix[ZombieKind.creeper],
      trencher: this.#plan.mix[ZombieKind.trencher],
    };
    for (const [kind, share] of [
      [ZombieKind.runner, runner],
      [ZombieKind.creeper, creeper],
      [ZombieKind.trencher, trencher],
    ] as const) {
      lot -= share;
      if (lot < 0) {
        return kind;
      }
    }
    return ZombieKind.guest;
  }

  #endBreaks(tick: number): void {
    const over = this.#breaks.filter(({ at }) => at <= tick);
    if (over.length === 0) {
      return;
    }
    this.#breaks = this.#breaks.filter(({ at }) => at > tick);
    for (const { kind, feet, yaw } of over) {
      const { health } = this.#plan;
      const zombie = this.#horde.raise({ kind, feet, yaw, hasHelmet: false }, health * SECOND_SHIFT_HEALTH);
      zombie.isOnSecondShift = true;
    }
  }

  /** Those who have been too far away for too long. The last few run. */
  #findLost(): Zombie[] {
    const isLast = this.#boss === null && this.left <= LAST_ONES;
    const lost: Zombie[] = [];
    for (const zombie of this.#horde.zombies) {
      if (isLast) {
        zombie.pace = Math.max(zombie.pace, LAST_PACE);
        zombie.isImpatient = true;
      }
      const isFar = this.#horde.stepsFrom(this.#grid.nodeAt(zombie.feet)) > FAR.steps;
      const ticks = isFar ? (this.#farTicks.get(zombie.id) ?? 0) + LOOKS_EVERY : 0;
      this.#farTicks.set(zombie.id, ticks);
      if (ticks > FAR.ticks) {
        lost.push(zombie);
        this.#farTicks.delete(zombie.id);
      }
    }
    return lost;
  }
}
