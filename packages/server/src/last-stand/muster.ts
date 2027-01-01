import { BEARINGS, Bearing } from "@rookmarch/shared/last-stand/bearing";
import { crowdOf, type Push, pushAt, STAND_TICKS } from "@rookmarch/shared/last-stand/pushes";
import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import type { Random } from "../bots/aim.ts";
import type { Horde, Prey } from "../night/horde.ts";
import type { Arrivals } from "./arrivals.ts";

/** The crowd is complete after so many ticks, and its first part is there much sooner. */
const FILLING_TICKS = TICKS_PER_SECOND * 20;
const VANGUARD = { share: 0.35, ticks: TICKS_PER_SECOND * 3 } as const;
/** When the first howler comes, and how long it takes until the next one after that. */
const HOWLERS = { first: TICKS_PER_SECOND * 14, every: TICKS_PER_SECOND * 28 } as const;
/** How many a howler calls: as a share of the crowd, and at least. They come on top of it. */
const CALLED = { share: 0.2, least: 4 } as const;
/** More than these are never up, whoever calls. */
const MOST = 120;
/** Two sides of a push lie at least so many steps of the compass apart. */
const APART = 2;
/** An ox takes this much more for each person besides the first. */
const OX_PER_PERSON = 0.45;

/** Who of the dead comes in a push, when, and from where. */
export class Muster {
  readonly #horde: Horde;
  readonly #arrivals: Arrivals;
  readonly #random: Random;
  #push: Push;
  #bearings: readonly Bearing[];
  /** For how long the push has gone on, null while none does. */
  #ticks: number | null = null;
  #untilNext = 0;
  #untilHowler = 0;
  #raised = 0;
  #oxen = 0;
  /** How many have been called who are still to come. */
  #called = 0;

  constructor(horde: Horde, arrivals: Arrivals, random: Random) {
    this.#horde = horde;
    this.#arrivals = arrivals;
    this.#random = random;
    this.#push = pushAt(1);
    this.#bearings = this.#drawn([]);
  }

  /** From where they come now or next. */
  get bearings(): readonly Bearing[] {
    return this.#bearings;
  }

  /** What a blow of an ordinary one takes from somebody. */
  get blow(): number {
    return this.#push.blow;
  }

  /** Decides where the next push comes from, so that people can prepare for it. */
  plan(number: number): void {
    this.#push = pushAt(number);
    this.#bearings = this.#drawn(this.#bearings);
  }

  begin(): void {
    this.#ticks = 0;
    this.#untilNext = 0;
    this.#untilHowler = HOWLERS.first;
    this.#raised = 0;
    this.#oxen = 0;
    this.#called = 0;
    this.#horde.commonHealth = this.#push.health;
  }

  /** Nobody else gets up from now on. */
  end(): void {
    this.#ticks = null;
  }

  /** A howler has been heard. */
  call(people: number): void {
    this.#called += Math.max(CALLED.least, Math.round(crowdOf(this.#push, people) * CALLED.share));
  }

  /** One of them has got lost and comes again elsewhere. */
  recall(): void {
    this.#called += this.#ticks === null ? 0 : 1;
  }

  /** Lets a tick pass, in which at most one of each sort gets up. */
  step(prey: readonly Prey[], people: number): void {
    if (this.#ticks === null || prey.length === 0) {
      return;
    }
    this.#ticks += 1;
    const crowd = crowdOf(this.#push, people);
    this.#bringOrdinary(prey, crowd);
    this.#bringHowler(prey);
    this.#bringOx(prey, people);
  }

  #bringOrdinary(prey: readonly Prey[], crowd: number): void {
    this.#untilNext -= 1;
    const isCalled = this.#called > 0;
    if (this.#untilNext > 0 || this.#horde.size >= (isCalled ? MOST : crowd)) {
      return;
    }
    const isRunner = this.#random() < this.#push.runners;
    const isUp = this.#raise(isRunner ? ZombieKind.runner : ZombieKind.walker, prey);
    if (isUp) {
      const isVanguard = this.#raised < crowd * VANGUARD.share;
      this.#raised += 1;
      this.#called -= isCalled ? 1 : 0;
      this.#untilNext = isVanguard || isCalled ? VANGUARD.ticks / (crowd * VANGUARD.share) : FILLING_TICKS / crowd;
    }
  }

  #bringHowler(prey: readonly Prey[]): void {
    this.#untilHowler -= 1;
    const up = Array.from(this.#horde.zombies).filter(({ kind }) => kind === ZombieKind.howler).length;
    if (this.#untilHowler <= 0 && up < this.#push.howlers && this.#raise(ZombieKind.howler, prey)) {
      this.#untilHowler = HOWLERS.every;
    }
  }

  /** Spread evenly over the push. */
  #bringOx(prey: readonly Prey[], people: number): void {
    const due = (STAND_TICKS.push * (this.#oxen + 1)) / (this.#push.oxen + 2);
    if (this.#oxen < this.#push.oxen && (this.#ticks ?? 0) >= due) {
      const health = this.#push.health * (1 + OX_PER_PERSON * (people - 1));
      this.#oxen += this.#raise(ZombieKind.ox, prey, health) ? 1 : 0;
    }
  }

  #raise(kind: ZombieKind, prey: readonly Prey[], health = this.#push.health): boolean {
    const sides = kind === ZombieKind.runner ? this.#flanks : this.#bearings;
    const feet = this.#arrivals.choose(sides, prey) ?? this.#arrivals.choose(BEARINGS, prey);
    const [first] = prey;
    if (feet === null || first === undefined) {
      return false;
    }
    const yaw = Math.atan2(feet[0] - first.feet[0], feet[2] - first.feet[2]);
    // A helmet is only worn by those who would have had one.
    const hasHelmet = kind === ZombieKind.walker && this.#random() < 0.4;
    this.#horde.raise({ kind, feet, yaw, hasHelmet }, health);
    return true;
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
