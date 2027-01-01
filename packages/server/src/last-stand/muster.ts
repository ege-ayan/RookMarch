import { BEARINGS, Bearing } from "@rookmarch/shared/last-stand/bearing";
import { crowdOf, type Push, pushAt, STAND_TICKS } from "@rookmarch/shared/last-stand/pushes";
import type { Position } from "@rookmarch/shared/movement/collision";
import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import type { Random } from "../bots/aim.ts";
import type { Horde, Prey } from "../night/horde.ts";
import type { Arrivals } from "./arrivals.ts";

/** Between two rushes there are so many of the crowd, who come one by one from all around. */
const STRAGGLERS = { share: 0.4, fillingTicks: TICKS_PER_SECOND * 14 } as const;
/** A rush brings at least this share of the crowd, whoever is still up, and all of it within so many ticks. */
const RUSH = { share: 0.6, ticks: TICKS_PER_SECOND * 7 } as const;
/** They get up in squads of so many, near to each other. */
const SQUAD = { least: 3, most: 6 } as const;
/** When the first howler comes, and how long it takes until the next one after that. */
const HOWLERS = { first: TICKS_PER_SECOND * 9, every: TICKS_PER_SECOND * 24 } as const;
/** How many a howler calls: as a share of the crowd, and at least. They come on top of it. */
const CALLED = { share: 0.2, least: 4 } as const;
/** How many are drawn by the noise of a box that comes down: always, and for each person. */
const GUARDS = { least: 2, perPerson: 0.5 } as const;
/** More than these are never up, whoever calls. */
const MOST = 120;
/** Two sides of a push lie at least so many steps of the compass apart. */
const APART = 2;
/** A walker may go around by the next side. */
const STRAYS = 0.5;
/** An ox takes this much more for each person besides the first. */
const OX_PER_PERSON = 0.45;

/** Some that belong together and are still to come. `near` is where the first of them has got up. */
type Squad = { kind: ZombieKind; left: number; sides: readonly Bearing[]; near: Position | null };

/** Who of the dead comes in a push, when, and from where. */
export class Muster {
  readonly #horde: Horde;
  readonly #arrivals: Arrivals;
  readonly #random: Random;
  #push: Push;
  #bearings: readonly Bearing[];
  /** For how long the push has gone on, null while none does. */
  #ticks: number | null = null;
  #rushes = 0;
  #squads: Squad[] = [];
  /** Between two that get up in a rush, and until the next one. */
  #pause = 0;
  #untilNext = 0;
  #untilStraggler = 0;
  #untilHowler = 0;
  #oxen = 0;

  constructor(horde: Horde, arrivals: Arrivals, random: Random) {
    this.#horde = horde;
    this.#arrivals = arrivals;
    this.#random = random;
    this.#push = pushAt(1);
    this.#bearings = this.#drawn([]);
  }

  /** From where the rush comes that goes on, or else the next one. */
  get bearings(): readonly Bearing[] {
    return this.#bearings;
  }

  /** How many rushes there have been in this push. */
  get rushes(): number {
    return this.#rushes;
  }

  /** In ticks, null when none follows in this push. */
  get untilRush(): number | null {
    const due = this.#push.rushes[this.#rushes];
    return due === undefined || this.#ticks === null ? null : due - this.#ticks;
  }

  /** What a blow of an ordinary one takes from somebody. */
  get blow(): number {
    return this.#push.blow;
  }

  /** Decides where the next push comes from, so that people can prepare for it. */
  plan(number: number): void {
    this.#push = pushAt(number);
    this.#rushes = 0;
    this.#bearings = this.#drawn(this.#bearings);
  }

  begin(): void {
    this.#ticks = 0;
    this.#rushes = 0;
    this.#squads = [];
    this.#untilStraggler = 0;
    this.#untilHowler = HOWLERS.first;
    this.#oxen = 0;
    this.#horde.commonHealth = this.#push.health;
  }

  /** Nobody else gets up from now on. */
  end(): void {
    this.#ticks = null;
    this.#squads = [];
  }

  /** A howler has been heard there. */
  call(place: Position, people: number): void {
    const count = Math.max(CALLED.least, Math.round(crowdOf(this.#push, people) * CALLED.share));
    this.#expect(count, [this.#arrivals.sideOf(place)]);
  }

  /** One of them has got lost and comes again elsewhere. */
  recall(): void {
    if (this.#ticks !== null) {
      this.#squads.push({ kind: ZombieKind.walker, left: 1, sides: BEARINGS, near: null });
    }
  }

  /** Something has come down there with a noise. */
  guard(place: Position, prey: readonly Prey[], people: number): void {
    for (let count = GUARDS.least + Math.round(people * GUARDS.perPerson); count > 0; count -= 1) {
      const feet = this.#arrivals.beside(place, prey);
      if (feet !== null) {
        this.#raise(ZombieKind.walker, feet, prey);
      }
    }
  }

  /** Lets a tick pass. True when a rush has begun, or it is known where the next one comes from. */
  step(prey: readonly Prey[], people: number): boolean {
    if (this.#ticks === null || prey.length === 0) {
      return false;
    }
    this.#ticks += 1;
    const crowd = crowdOf(this.#push, people);
    const hasBegun = this.untilRush !== null && this.untilRush <= 0;
    if (hasBegun) {
      this.#rush(crowd);
    }
    const wasRushing = this.#squads.length > 0;
    this.#bringSquads(prey);
    this.#bringStragglers(prey, crowd);
    this.#bringHowler(prey);
    this.#bringOx(prey, people);
    const isOver = wasRushing && this.#squads.length === 0 && this.untilRush !== null;
    if (isOver) {
      this.#bearings = this.#drawn(this.#bearings);
    }
    return hasBegun || isOver;
  }

  #rush(crowd: number): void {
    this.#rushes += 1;
    const count = Math.max(Math.ceil(crowd * RUSH.share), crowd - this.#horde.size);
    this.#expect(count, this.#bearings);
    this.#pause = RUSH.ticks / count;
  }

  /** Puts so many into squads. Those of runners come from another side than all others. */
  #expect(count: number, sides: readonly Bearing[]): void {
    for (let left = count; left > 0; ) {
      const size = Math.min(left, SQUAD.least + Math.floor(this.#random() * (SQUAD.most - SQUAD.least + 1)));
      const isPack = this.#random() < this.#push.runners;
      const kind = isPack ? ZombieKind.runner : ZombieKind.walker;
      this.#squads.push({ kind, left: size, sides: isPack ? this.#flanks : sides, near: null });
      left -= size;
    }
  }

  #bringSquads(prey: readonly Prey[]): void {
    this.#untilNext -= 1;
    const [squad] = this.#squads;
    if (squad === undefined || this.#untilNext > 0 || this.#horde.size >= MOST) {
      return;
    }
    const near = squad.near === null ? null : this.#arrivals.beside(squad.near, prey);
    const feet = near ?? this.#arrivals.choose(squad.sides, prey) ?? this.#arrivals.choose(BEARINGS, prey);
    this.#untilNext = this.#pause;
    if (feet !== null) {
      this.#raise(squad.kind, feet, prey);
      squad.near ??= feet;
      squad.left -= 1;
    }
    if (squad.left === 0) {
      this.#squads.shift();
    }
  }

  #bringStragglers(prey: readonly Prey[], crowd: number): void {
    this.#untilStraggler -= 1;
    const most = crowd * STRAGGLERS.share;
    if (this.#untilStraggler <= 0 && this.#horde.size < most) {
      const isRunner = this.#random() < this.#push.runners / 2;
      this.#bring(isRunner ? ZombieKind.runner : ZombieKind.walker, BEARINGS, prey);
      this.#untilStraggler = STRAGGLERS.fillingTicks / most;
    }
  }

  #bringHowler(prey: readonly Prey[]): void {
    this.#untilHowler -= 1;
    const up = Array.from(this.#horde.zombies).filter(({ kind }) => kind === ZombieKind.howler).length;
    const isDue = this.#untilHowler <= 0 && up < this.#push.howlers;
    if (isDue && this.#bring(ZombieKind.howler, BEARINGS, prey)) {
      this.#untilHowler = HOWLERS.every;
    }
  }

  /** Spread evenly over the push. */
  #bringOx(prey: readonly Prey[], people: number): void {
    const due = (STAND_TICKS.push * (this.#oxen + 1)) / (this.#push.oxen + 2);
    if (this.#oxen < this.#push.oxen && (this.#ticks ?? 0) >= due) {
      const health = this.#push.health * (1 + OX_PER_PERSON * (people - 1));
      this.#oxen += this.#bring(ZombieKind.ox, this.#bearings, prey, health) ? 1 : 0;
    }
  }

  #bring(kind: ZombieKind, sides: readonly Bearing[], prey: readonly Prey[], health?: number): boolean {
    const feet = this.#arrivals.choose(sides, prey) ?? this.#arrivals.choose(BEARINGS, prey);
    if (feet !== null) {
      this.#raise(kind, feet, prey, health);
    }
    return feet !== null;
  }

  #raise(kind: ZombieKind, feet: Position, [first]: readonly Prey[], health = this.#push.health): void {
    const yaw = first === undefined ? 0 : Math.atan2(feet[0] - first.feet[0], feet[2] - first.feet[2]);
    // A helmet is only worn by those who would have had one.
    const hasHelmet = kind === ZombieKind.walker && this.#random() < 0.4;
    const zombie = this.#horde.raise({ kind, feet, yaw, hasHelmet }, health);
    const strays = this.#random() < STRAYS ? 0 : Math.sign(this.#random() - 0.5);
    zombie.side = turned(this.#arrivals.sideOf(feet), strays);
    zombie.lane = this.#random() * 2 - 1;
  }

  /** To the left and right of where all others come from. */
  get #flanks(): Bearing[] {
    const beside = this.#bearings.flatMap((bearing) => [turned(bearing, -APART), turned(bearing, APART)]);
    const free = beside.filter((bearing) => !this.#bearings.includes(bearing));
    return free.length === 0 ? beside : free;
  }

  /** Sides that lie apart from each other, and none that was used last if that is possible. */
  #drawn(last: readonly Bearing[]): readonly Bearing[] {
    const drawn: Bearing[] = [];
    const shuffled = BEARINGS.map((bearing) => ({ bearing, luck: this.#random() + (last.includes(bearing) ? 1 : 0) }))
      .toSorted((one, other) => one.luck - other.luck)
      .map(({ bearing }) => bearing);
    for (const bearing of shuffled) {
      const isApart = drawn.every((other) => stepsBetween(bearing, other) >= APART);
      if (isApart && drawn.length < this.#push.sides) {
        drawn.push(bearing);
      }
    }
    return drawn.toSorted((one, other) => one - other);
  }
}

function turned(bearing: Bearing, by: number): Bearing {
  return BEARINGS[(bearing + by + BEARINGS.length) % BEARINGS.length] ?? Bearing.north;
}

function stepsBetween(one: Bearing, other: Bearing): number {
  const steps = Math.abs(one - other);
  return Math.min(steps, BEARINGS.length - steps);
}
