import type { Position } from "@rookmarch/shared/movement/collision";
import {
  heavyOf,
  mostAtOnce,
  paceShares,
  playerFactor,
  specialCount,
  specialKinds,
  waveSize,
} from "@rookmarch/shared/night/waves";
import { isHeavy, isSpecial, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { firstBlock } from "@rookmarch/shared/world/raycast";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { Random } from "../bots/aim.ts";
import type { Horde, Prey } from "./horde.ts";
import { type HordeGrid, LEVELS, NOWHERE } from "./horde-grid.ts";
import type { Zombie } from "./zombie.ts";

/** How the pressure goes up and down in a wave. It changes when the dead come, and never how many. */
const Mood = { buildUp: 0, peak: 1, fade: 2, rest: 3 } as const;
type Mood = (typeof Mood)[keyof typeof Mood];

/** How many come at a time for someone alone. Each further person and each wave lets them grow by a share of that. */
const PACK = { least: 3, most: 8, perPerson: 0.4, perWave: 0.05, everyTicks: TICKS_PER_SECOND * 4 } as const;
/** While the pressure is off, one walks in now and then. */
const TRICKLE_TICKS = TICKS_PER_SECOND * 3;
const PEAK_TICKS = TICKS_PER_SECOND * 4;
const REST_TICKS = { least: TICKS_PER_SECOND * 8, most: TICKS_PER_SECOND * 15 } as const;

/** What puts someone under stress, which is full at 1. */
const STRESS = {
  perDamage: 1 / 100,
  down: 0.5,
  nearKill: 0.05,
  farKill: 0.02,
  /** A second without any of the dead near. */
  relief: 0.08,
  high: 0.8,
  low: 0.5,
} as const;
const NEAR = { kill: 5, farKill: 12, alone: 8 } as const;

/** Where the dead come up: so many steps from the nearest person, and not in anyone's sight if that is near. */
const RISING = { fromSteps: 18, toSteps: 75, fromMetres: 16, unseenWithin: 42, tries: 60 } as const;
/** The first special one, and the others after it. The heavy one lets people get into the wave before it comes. */
const GUEST_TICKS = { first: TICKS_PER_SECOND * 9, next: TICKS_PER_SECOND * 7 } as const;
const HEAVY_TICKS = TICKS_PER_SECOND * 14;
/** Some come at once when a siren calls. */
const CALLED = { alone: 5, perPerson: 2 } as const;
/** With fewer left than this they all run, so that nobody keeps the last one for later. */
const LAST_ONES = 3;

/** Decides when and where the dead of a wave come up. */
export class Director {
  readonly #world: VoxelWorld;
  readonly #grid: HordeGrid;
  readonly #horde: Horde;
  readonly #random: Random;
  /** Nodes on the ground under the open sky. */
  readonly #ground: readonly number[];
  readonly #stress = new Map<number, number>();
  #mood: Mood = Mood.buildUp;
  #moodTicks = 0;
  #nextPackIn = 0;
  #toCome: ZombieKind[] = [];
  /** Those that are not ordinary, and how long until the next of them comes. */
  #guests: ZombieKind[] = [];
  #nextGuestIn = 0;
  /** `health` is null for one that has not been up yet. */
  #heavy: { kind: ZombieKind; health: number | null } | null = null;
  #heavyIn = 0;
  #wave = 0;
  #people = 1;

  constructor(world: VoxelWorld, grid: HordeGrid, horde: Horde, random: Random) {
    this.#world = world;
    this.#grid = grid;
    this.#horde = horde;
    this.#random = random;
    this.#ground = Array.from({ length: grid.nodeCount }, (_, node) => node).filter(
      (node) => grid.isFloor(node) && grid.isOpen(node) && node % LEVELS === 0,
    );
  }

  /** How many are still to be laid to rest. */
  get left(): number {
    return this.#toCome.length + this.#guests.length + (this.#heavy === null ? 0 : 1) + this.#horde.size;
  }

  begin(wave: number, people: number): void {
    this.#wave = wave;
    this.#people = people;
    this.#toCome = this.#shuffled(waveSize(wave, people));
    this.#guests = this.#invited(wave, people);
    this.#nextGuestIn = GUEST_TICKS.first;
    const heavy = heavyOf(wave);
    this.#heavy = heavy === null ? null : { kind: heavy, health: null };
    this.#heavyIn = HEAVY_TICKS;
    this.#mood = Mood.buildUp;
    this.#moodTicks = 0;
    this.#nextPackIn = 0;
  }

  clear(): void {
    this.#toCome = [];
    this.#guests = [];
    this.#heavy = null;
    this.#stress.clear();
  }

  /** One who got stuck comes again somewhere else. */
  recall({ kind, health }: Pick<Zombie, "kind" | "health">): void {
    if (isHeavy(kind)) {
      this.#heavy = { kind, health };
    } else if (isSpecial(kind)) {
      this.#guests.push(kind);
    } else {
      this.#toCome.push(kind);
    }
  }

  /** A siren calls: more come than was planned, and right away. */
  summon(): void {
    const count = CALLED.alone + CALLED.perPerson * (this.#people - 1);
    this.#toCome.push(...this.#shuffled(count));
    this.#mood = Mood.buildUp;
    this.#nextPackIn = 0;
  }

  frighten(id: number, damage: number): void {
    this.#add(id, damage * STRESS.perDamage);
  }

  wentDown(id: number): void {
    this.#add(id, STRESS.down);
  }

  killed(id: number, metres: number): void {
    if (metres < NEAR.farKill) {
      this.#add(id, metres < NEAR.kill ? STRESS.nearKill : STRESS.farKill);
    }
  }

  /** Lets a tick pass, in which some may come up. */
  step(prey: readonly Prey[], commonHealth: number): void {
    this.#relieve(prey);
    this.#sway(prey);
    this.#nextPackIn -= 1;
    this.#welcome(prey, commonHealth);
    if (this.#toCome.length === 0 || this.#nextPackIn > 0 || this.#mood === Mood.fade || prey.length === 0) {
      return;
    }
    const isCalm = this.#mood === Mood.rest;
    const room = mostAtOnce(this.#wave, this.#people) - this.#horde.size;
    const growth = 1 + PACK.perPerson * (this.#people - 1) + PACK.perWave * (this.#wave - 1);
    const pack = Math.round((PACK.least + this.#random() * (PACK.most - PACK.least)) * growth);
    this.#nextPackIn = isCalm ? TRICKLE_TICKS : PACK.everyTicks;
    this.#raise(Math.min(room, isCalm ? 1 : pack), prey, commonHealth);
  }

  /** Lets those come up that are not ordinary, unless enough of them are up. */
  #welcome(prey: readonly Prey[], commonHealth: number): void {
    this.#nextGuestIn -= 1;
    this.#heavyIn -= 1;
    if (this.#heavy !== null && this.#heavyIn <= 0) {
      const { kind, health } = this.#heavy;
      const strength = commonHealth * playerFactor(this.#people);
      if (this.#raiseOne(kind, prey, strength, health ?? undefined)) {
        this.#heavy = null;
      }
    }
    const up = Array.from(this.#horde.zombies).filter(({ kind }) => isSpecial(kind)).length;
    const next = this.#guests.at(-1);
    if (next === undefined || this.#nextGuestIn > 0 || up > this.#people || this.#mood === Mood.fade) {
      return;
    }
    if (this.#raiseOne(next, prey, commonHealth)) {
      this.#guests.pop();
      this.#nextGuestIn = GUEST_TICKS.next;
    }
  }

  /** False when there is no place for it now. */
  #raiseOne(kind: ZombieKind, prey: readonly Prey[], commonHealth: number, left?: number): boolean {
    const place = prey.length === 0 ? null : this.#risingPlace(prey);
    if (place === null) {
      return false;
    }
    const yaw = this.#random() * Math.PI * 2;
    this.#horde.raise({ kind, feet: this.#grid.placeOf(place), yaw, hasHelmet: false }, commonHealth, left);
    return true;
  }

  /** The newest kind comes for certain, the others by chance. Those at the end come first. */
  #invited(wave: number, people: number): ZombieKind[] {
    const kinds = specialKinds(wave);
    return Array.from({ length: specialCount(wave, people) }, (_, index) => {
      return kinds[index === 0 ? 0 : Math.floor(this.#random() * kinds.length)] ?? ZombieKind.drowned;
    }).toReversed();
  }

  #raise(count: number, prey: readonly Prey[], commonHealth: number): void {
    const middle = count > 0 ? this.#risingPlace(prey) : null;
    if (middle === null) {
      return;
    }
    const isLast = this.left <= LAST_ONES;
    for (let index = 0; index < count; index += 1) {
      const kind = this.#toCome.pop();
      if (kind === undefined) {
        return;
      }
      const feet = this.#besides(middle);
      this.#horde.raise(
        {
          kind: isLast ? ZombieKind.sprinter : kind,
          feet,
          yaw: this.#random() * Math.PI * 2,
          hasHelmet: this.#wave >= 3 && this.#random() < 0.25,
        },
        commonHealth,
      );
    }
  }

  /** The best of some places taken at random: rather behind people than before them. */
  #risingPlace(prey: readonly Prey[]): number | null {
    for (let attempt = 0; attempt < RISING.tries; attempt += 1) {
      const node = this.#ground[Math.floor(this.#random() * this.#ground.length)] ?? NOWHERE;
      const steps = this.#horde.stepsFrom(node);
      if (steps >= RISING.fromSteps && steps <= RISING.toSteps && this.#isHidden(node, prey)) {
        return node;
      }
    }
    return null;
  }

  #isHidden(node: number, prey: readonly Prey[]): boolean {
    const [x, y, z] = this.#grid.placeOf(node);
    return prey.every(({ feet }) => {
      const metres = Math.hypot(feet[0] - x, feet[2] - z);
      const isSeen = (): boolean =>
        metres < RISING.unseenWithin &&
        firstBlock(this.#world, [feet[0], feet[1] + 1.6, feet[2]], [x, y + 1.2, z]) === null;
      return metres > RISING.fromMetres && !isSeen();
    });
  }

  /** Somewhere within a few steps of a node. */
  #besides(node: number): Position {
    let place = node;
    for (let steps = Math.floor(this.#random() * 5); steps > 0; steps -= 1) {
      const ways = this.#grid.waysFrom(place).filter(({ to }) => this.#grid.isStep(place, to) && this.#grid.isOpen(to));
      place = ways[Math.floor(this.#random() * ways.length)]?.to ?? place;
    }
    return this.#grid.placeOf(place);
  }

  #sway(prey: readonly Prey[]): void {
    this.#moodTicks += 1;
    const stress = Math.max(0, ...prey.map(({ id }) => this.#stress.get(id) ?? 0));
    const isOver =
      (this.#mood === Mood.buildUp && stress > STRESS.high) ||
      (this.#mood === Mood.peak && this.#moodTicks > PEAK_TICKS) ||
      (this.#mood === Mood.fade && stress < STRESS.low) ||
      (this.#mood === Mood.rest && this.#moodTicks > REST_TICKS.least + this.#random() * REST_TICKS.most);
    if (isOver) {
      this.#mood = NEXT_MOOD[this.#mood];
      this.#moodTicks = 0;
    }
  }

  #relieve(prey: readonly Prey[]): void {
    const zombies = Array.from(this.#horde.zombies);
    for (const { id, feet } of prey) {
      const isAlone = zombies.every((zombie) => {
        return Math.hypot(zombie.feet[0] - feet[0], zombie.feet[2] - feet[2]) > NEAR.alone;
      });
      if (isAlone) {
        this.#add(id, -STRESS.relief / TICKS_PER_SECOND);
      }
    }
  }

  #add(id: number, stress: number): void {
    this.#stress.set(id, Math.min(1, Math.max(0, (this.#stress.get(id) ?? 0) + stress)));
  }

  /** A wave's dead in the order in which they come: the slow ones rather first. */
  #shuffled(count: number): ZombieKind[] {
    const { sprinters, joggers } = paceShares(this.#wave);
    return Array.from({ length: count }, () => {
      const lot = this.#random();
      if (lot < sprinters) {
        return ZombieKind.sprinter;
      }
      return lot < sprinters + joggers ? ZombieKind.jogger : ZombieKind.shambler;
    });
  }
}

const NEXT_MOOD: Readonly<Record<Mood, Mood>> = {
  [Mood.buildUp]: Mood.peak,
  [Mood.peak]: Mood.fade,
  [Mood.fade]: Mood.rest,
  [Mood.rest]: Mood.buildUp,
};
