import { ARSENAL, type ThrownWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";
import { GRAVITY } from "@rookmarch/shared/combat/bullet";
import { LIFT } from "@rookmarch/shared/combat/grenade";
import { type Arms, THROW_TICKS } from "@rookmarch/shared/combat/soldier";
import { lookAlong } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerInput } from "@rookmarch/shared/movement/player";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import type { Aim, Look, Random } from "./aim.ts";
import type { Target } from "./attention.ts";
import { metresBetween, type Person, type Scene } from "./scene.ts";

/** How far away somebody has to be for each thing that does harm, in metres. */
const REACH: ReadonlyMap<ThrownWeapon, { least: number; most: number }> = new Map<
  ThrownWeapon,
  { least: number; most: number }
>([
  [Weapon.grenade, { least: 11, most: 27 }],
  [Weapon.molotov, { least: 9, most: 25 }],
  // What comes down after it wants more room.
  [Weapon.signalSmoke, { least: 20, most: 30 }],
]);
/** What is left where somebody rests, for friends or for enemies. */
const LEFT_BEHIND: ReadonlySet<ThrownWeapon> = new Set<ThrownWeapon>([
  Weapon.ammoBox,
  Weapon.medicineBox,
  Weapon.bouncingMine,
  Weapon.sandbags,
]);

/** People this near to each other, in metres, are worth a grenade together. */
const CLUSTER_METRES = 5;
/** How much rarer a grenade is at each look at people who stay in sight. */
const THROW_SHARE = { cluster: 0.2, one: 0.05 } as const;
/** What is set down lands this far ahead, and smoke hides somebody best from this far away, in metres. */
const SETTING_METRES = 1.2;
const SCREEN_METRES = 8;
/** A throw that has not worked out by then is let go anyway. */
const LIMIT_TICKS = TICKS_PER_SECOND * 1.5;
const GOOD_ENOUGH = 0.08;

/** Something that is to land at a place, planned at the tick `since`. */
type Throw = { weapon: ThrownWeapon; place: Position; since: number };

/** What a bot has seen of its enemy at its last look and at this one. */
type Glimpse = { before: Target | null; target: Target | null };

/** Decides what a bot throws or sets down, and does so. */
export class Thrower {
  readonly #chance: number;
  readonly #random: Random;
  #plan: Throw | null = null;

  /** `chance` is how often it throws something when that is worth it. */
  constructor(chance: number, random: Random) {
    this.#chance = chance;
    this.#random = random;
  }

  get isBusy(): boolean {
    return this.#plan !== null;
  }

  forget(): void {
    this.#plan = null;
  }

  /** For someone who has just gone behind something, for several at once, and now and then for one. */
  consider(arms: Arms, eyes: Position, { before, target }: Glimpse, { people, tick }: Scene): void {
    const weapon = leftOf(arms);
    const reach = weapon === null ? undefined : REACH.get(weapon);
    const isLost = before?.isVisible === true && target?.isVisible === false;
    const seen = isLost ? before.person : target?.person;
    if (weapon === null || reach === undefined || seen === undefined || !(isLost || target?.isVisible === true)) {
      return;
    }
    const metres = metresBetween(eyes, seen.feet);
    const isInReach = metres > reach.least && metres < reach.most;
    const share = isInCluster(seen, people) ? THROW_SHARE.cluster : THROW_SHARE.one;
    if (isInReach && this.#random() < this.#chance * (isLost ? 1 : share)) {
      this.#plan = { weapon, place: seen.feet, since: tick };
    }
  }

  /** Hides from a threat behind smoke. */
  screen(arms: Arms, eyes: Position, threat: Position, tick: number): void {
    if (leftOf(arms) === Weapon.smokeGrenade) {
      const share = Math.min(1, SCREEN_METRES / metresBetween(eyes, threat));
      const [x, y, z] = eyes;
      const place: Position = [x + (threat[0] - x) * share, y + (threat[1] - y) * share, z + (threat[2] - z) * share];
      this.#plan = { weapon: Weapon.smokeGrenade, place, since: tick };
    }
  }

  /** Leaves something where it rests for a while. */
  setDown(arms: Arms, [x, y, z]: Position, { yaw }: Look, tick: number): void {
    const weapon = leftOf(arms);
    if (weapon !== null && LEFT_BEHIND.has(weapon)) {
      const place: Position = [x - Math.sin(yaw) * SETTING_METRES, y, z - Math.cos(yaw) * SETTING_METRES];
      this.#plan = { weapon, place, since: tick };
    }
  }

  /** What it does in this tick to carry out its plan. */
  serve({ throwTicks }: Arms, eyes: Position, aim: Aim, tick: number): Partial<Pick<PlayerInput, "utility">> {
    if (this.#plan === null) {
      return {};
    }
    const { weapon, place, since } = this.#plan;
    const { yaw } = lookAlong([place[0] - eyes[0], 0, place[2] - eyes[2]]);
    const { muzzleSpeed } = ARSENAL[weapon];
    const reach = muzzleSpeed === 0 ? 0 : Math.min(1, (GRAVITY * metresBetween(eyes, place)) / muzzleSpeed ** 2);
    const wanted = { yaw, pitch: Math.asin(reach) / 2 - LIFT };
    aim.turnTo(wanted, TICKS_PER_SECOND);
    const isTooLate = tick - since > LIMIT_TICKS;
    if (isTooLate || (throwTicks > 0 && throwTicks < THROW_TICKS.released)) {
      this.#plan = null;
      return {};
    }
    return { utility: throwTicks !== THROW_TICKS.released || !aim.isWithin(wanted, GOOD_ENOUGH) };
  }
}

/** What somebody could still throw, if anything. */
function leftOf({ thrown, thrownLeft }: Arms): ThrownWeapon | null {
  return thrownLeft > 0 ? thrown : null;
}

function isInCluster({ id, team, feet }: Person, people: readonly Person[]): boolean {
  return people.some(
    (other) => other.id !== id && other.team === team && metresBetween(other.feet, feet) < CLUSTER_METRES,
  );
}
