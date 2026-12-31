import { ARSENAL, Weapon } from "@rookmarch/shared/combat/arsenal";
import { type Bullet, flown } from "@rookmarch/shared/combat/bullet";
import { bounced } from "@rookmarch/shared/combat/grenade";
import type { Breach } from "@rookmarch/shared/destruction/shatter";
import { lookAlong } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { placeBetween } from "@rookmarch/shared/world/raycast";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import { firstMet, type Met, Surface } from "./first-met.ts";
import type { Scenery } from "./scenery.ts";

/** A bullet leaves the muzzle but flies along the line of sight. It has moved over to it by this many ticks. */
const JOINS_SIGHT_TICKS = 6;

/** What bursts here waits this long for the server's word on it. */
const REMEMBERED_TICKS = TICKS_PER_SECOND * 2;
/** A burst that was shown this near to where the server has it is the same one, in metres. */
const SAME_PLACE_METRES = 3;

/** What the server says of how a shot ended that bursts. */
export type Ending = { shooterId: number; weapon: Weapon; place: Position; breach: Breach };

/** Where a bullet, rocket or shell ended. `breach` is null until the server has said what broke. */
export type Impact = Met & { weapon: Weapon; breach: Breach | null };

/** Whether a burst is yet to be shown, was shown already, or belongs to nothing that was shown. */
export const Sighting = { coming: 0, seen: 1, missed: 2 } as const;
export type Sighting = (typeof Sighting)[keyof typeof Sighting];

/** `number` counts the shots of whoever fired it, and `metres` how far it has come. */
export type Tracer = {
  weapon: Weapon;
  number: number;
  place: Position;
  yaw: number;
  pitch: number;
  metres: number;
};

type Flying = {
  bullet: Bullet;
  next: Bullet;
  shooterId: number;
  number: number;
  muzzleOffset: Position;
  ticks: number;
  ending: Ending | null;
  /** Whom it has gone through. */
  pierced: Set<string>;
};

/** Whose ears hear what flies past them. */
export type Listener = { id: number; ears: Position };

/** A shot of somebody else that has flown past the ears without hitting anything there, so many metres away. */
export type Passing = { weapon: Weapon; place: Position; metres: number };

/** What has burst here before the server said so. */
type Seen = { shooterId: number; weapon: Weapon; place: Position; ticksLeft: number };

/** What is seen in the air. It looks right but hurts nobody: only the server decides on hits. */
export class BulletsInFlight {
  readonly #world: VoxelWorld;
  #flying: Flying[] = [];
  #seen: Seen[] = [];
  #remainder = 0;
  #passings: Passing[] = [];
  /** By shooter. */
  readonly #shots = new Map<number, number>();

  constructor(world: VoxelWorld) {
    this.#world = world;
  }

  /** `muzzle` is where the shot is seen to come from. */
  add(shooterId: number, bullet: Bullet, muzzle: Position): void {
    const [x, y, z] = bullet.position;
    const muzzleOffset: Position = [muzzle[0] - x, muzzle[1] - y, muzzle[2] - z];
    const number = (this.#shots.get(shooterId) ?? 0) + 1;
    this.#shots.set(shooterId, number);
    const start = { bullet, next: bullet, ticks: 0, ending: null, pierced: new Set<string>() };
    this.#flying.push({ ...start, shooterId, number, muzzleOffset });
  }

  /**
   * Takes the server's word for how a shot ends. One that is still in the air flies on until there, as
   * the server is ahead of what is shown.
   */
  foretell(ending: Ending): Sighting {
    const isSameShot = ({ shooterId, weapon }: { shooterId: number; weapon: Weapon }): boolean =>
      shooterId === ending.shooterId && weapon === ending.weapon;
    const seen = this.#seen.find((burst) => isSameShot(burst) && isNear(burst.place, ending.place));
    if (seen !== undefined) {
      this.#seen = this.#seen.filter((burst) => burst !== seen);
      return Sighting.seen;
    }
    const coming = this.#flying.find(
      ({ shooterId, bullet, ending: known }) => known === null && isSameShot({ shooterId, weapon: bullet.weapon }),
    );
    if (coming === undefined) {
      return Sighting.missed;
    }
    coming.ending = ending;
    return Sighting.coming;
  }

  /** Lets time pass among everything that is shown. Returns what was struck. */
  advance(seconds: number, scenery: Scenery, listener: Listener | null = null): Impact[] {
    const impacts: Impact[] = [];
    this.#passings = [];
    this.#remainder += seconds * TICKS_PER_SECOND;
    for (; this.#remainder >= 1; this.#remainder -= 1) {
      this.#seen = this.#seen
        .map((burst) => ({ ...burst, ticksLeft: burst.ticksLeft - 1 }))
        .filter(({ ticksLeft }) => ticksLeft > 0);
      this.#flying = this.#flying.filter((flying) => this.#fly(flying, scenery, impacts));
      this.#listen(listener);
    }
    return impacts;
  }

  /** What has flown past the listener in the last advance. */
  get passings(): readonly Passing[] {
    return this.#passings;
  }

  tracers(): Tracer[] {
    return this.#flying.flatMap(({ bullet, next, number, muzzleOffset, ticks }) => {
      if (ticks === 0) {
        return [];
      }
      const [x, y, z] = placeBetween(bullet.position, next.position, this.#remainder);
      const aside = Math.max(0, 1 - (ticks - 1 + this.#remainder) / JOINS_SIGHT_TICKS);
      const place: Position = [x + muzzleOffset[0] * aside, y + muzzleOffset[1] * aside, z + muzzleOffset[2] * aside];
      const metres = ((ticks - 1 + this.#remainder) * Math.hypot(...bullet.velocity)) / TICKS_PER_SECOND;
      return [{ weapon: bullet.weapon, number, place, metres, ...lookAlong(bullet.velocity) }];
    });
  }

  #listen(listener: Listener | null): void {
    if (listener === null) {
      return;
    }
    const { id, ears } = listener;
    for (const { bullet, next, shooterId } of this.#flying) {
      const share = shareNearest(bullet.position, next.position, ears);
      if (shooterId !== id && share >= 0 && share < 1) {
        const [x, y, z] = placeBetween(bullet.position, next.position, share);
        const metres = Math.hypot(x - ears[0], y - ears[1], z - ears[2]);
        this.#passings.push({ weapon: bullet.weapon, place: [x, y, z], metres });
      }
    }
  }

  /** False when the bullet has ended. */
  #fly(flying: Flying, scenery: Scenery, impacts: Impact[]): boolean {
    const { weapon, position } = flying.bullet;
    const { lifetimeTicks, fuseMetres, bounces } = ARSENAL[weapon];
    const { ending } = flying;
    if (flying.ticks >= lifetimeTicks) {
      if (ending !== null) {
        impacts.push(impactOf(ending));
      } else if (fuseMetres > 0 || (bounces && isTold(weapon))) {
        // Shells against aircraft burst by themselves before they could come down on friends.
        this.#strike(flying, { place: position, normal: [0, 1, 0], surface: Surface.air, material: null }, impacts);
      }
      return false;
    }
    flying.bullet = flying.next;
    flying.next = bounces ? bounced(this.#world, flying.bullet) : flown(flying.bullet);
    flying.ticks += 1;
    if (bounces) {
      return true;
    }
    if (ending !== null) {
      const isThere = hasPassed(flying.next, ending.place);
      if (isThere) {
        impacts.push(impactOf(ending));
      }
      return !isThere;
    }
    return this.#pass(flying, scenery, impacts);
  }

  /** Shows whatever a bullet meets on its way through a tick. False when that has stopped it. */
  #pass(flying: Flying, scenery: Scenery, impacts: Impact[]): boolean {
    const { bullet, next, shooterId, pierced } = flying;
    const { fuseMetres, pierces } = ARSENAL[bullet.weapon];
    const way = { from: bullet.position, to: next.position, fuse: fuseMetres, pierced };
    let met = firstMet(this.#world, scenery, shooterId, way);
    while (met !== null) {
      const { victim, ...where } = met;
      this.#strike(flying, where, impacts);
      if (victim === null || pierced.size >= pierces) {
        return false;
      }
      pierced.add(victim);
      met = firstMet(this.#world, scenery, shooterId, way);
    }
    return true;
  }

  /** Ends a shot before the server has said anything of it. */
  #strike({ shooterId, bullet: { weapon } }: Flying, met: Met, impacts: Impact[]): void {
    impacts.push({ ...met, weapon, breach: null });
    if (isTold(weapon)) {
      this.#seen.push({ shooterId, weapon, place: met.place, ticksLeft: REMEMBERED_TICKS });
    }
  }
}

/** How a burst looks that the server tells of. */
export function impactOf({ weapon, place, breach }: Ending): Impact {
  const material = breach.broken[0]?.material ?? null;
  return { place, normal: [0, 1, 0], surface: Surface.block, material, weapon, breach };
}

/** Whether the server tells everyone how a shot of this weapon ends. */
function isTold(weapon: Weapon): boolean {
  return ARSENAL[weapon].blast !== null || weapon === Weapon.smokeGrenade || weapon === Weapon.signalSmoke;
}

function hasPassed({ position, velocity }: Bullet, place: Position): boolean {
  const ahead = place.reduce((sum, metres, axis) => {
    return sum + (metres - (position[axis] ?? 0)) * (velocity[axis] ?? 0);
  }, 0);
  return ahead <= 0;
}

/** The share of a straight way at which it comes nearest to a place. Less than 0 is before it, and more than 1 behind. */
function shareNearest(from: Position, to: Position, place: Position): number {
  const way = to.map((at, axis) => at - (from[axis] ?? 0));
  const length = way.reduce((sum, metres) => sum + metres ** 2, 0);
  const along = way.reduce((sum, metres, axis) => sum + metres * ((place[axis] ?? 0) - (from[axis] ?? 0)), 0);
  return length === 0 ? -1 : along / length;
}

function isNear(one: Position, other: Position): boolean {
  return Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]) < SAME_PLACE_METRES;
}
