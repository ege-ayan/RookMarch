import { ARSENAL, type Weapon } from "@rookmarch/shared/combat/arsenal";
import { type Bullet, flown } from "@rookmarch/shared/combat/bullet";
import { lookAlong } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { placeBetween } from "@rookmarch/shared/world/raycast";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import { firstMet, type Met, Surface } from "./first-met.ts";
import type { Scenery } from "./scenery.ts";

/** A bullet leaves the muzzle but flies along the line of sight. It has moved over to it by this many ticks. */
const JOINS_SIGHT_TICKS = 6;

/** Where a bullet, rocket or shell ended. */
export type Impact = Met & { weapon: Weapon };

export type Tracer = { weapon: Weapon; place: Position; yaw: number; pitch: number };

type Flying = { bullet: Bullet; next: Bullet; shooterId: number; muzzleOffset: Position; ticks: number };

/** What is seen in the air. It looks right but hurts nobody: only the server decides on hits. */
export class BulletsInFlight {
  readonly #world: VoxelWorld;
  #flying: Flying[] = [];
  #remainder = 0;

  constructor(world: VoxelWorld) {
    this.#world = world;
  }

  /** `muzzle` is where the shot is seen to come from. */
  add(shooterId: number, bullet: Bullet, muzzle: Position): void {
    const [x, y, z] = bullet.position;
    const muzzleOffset: Position = [muzzle[0] - x, muzzle[1] - y, muzzle[2] - z];
    this.#flying.push({ bullet, next: bullet, shooterId, muzzleOffset, ticks: 0 });
  }

  /** Lets time pass among everything that is shown. Returns what was struck. */
  advance(seconds: number, scenery: Scenery): Impact[] {
    const impacts: Impact[] = [];
    this.#remainder += seconds * TICKS_PER_SECOND;
    for (; this.#remainder >= 1; this.#remainder -= 1) {
      this.#flying = this.#flying.filter((flying) => this.#fly(flying, scenery, impacts));
    }
    return impacts;
  }

  tracers(): Tracer[] {
    return this.#flying.flatMap(({ bullet, next, muzzleOffset, ticks }) => {
      if (ticks === 0) {
        return [];
      }
      const [x, y, z] = placeBetween(bullet.position, next.position, this.#remainder);
      const aside = Math.max(0, 1 - (ticks - 1 + this.#remainder) / JOINS_SIGHT_TICKS);
      const place: Position = [x + muzzleOffset[0] * aside, y + muzzleOffset[1] * aside, z + muzzleOffset[2] * aside];
      return [{ weapon: bullet.weapon, place, ...lookAlong(bullet.velocity) }];
    });
  }

  /** False when the bullet has ended. */
  #fly(flying: Flying, scenery: Scenery, impacts: Impact[]): boolean {
    const { weapon, position } = flying.bullet;
    const { lifetimeTicks, fuseMetres } = ARSENAL[weapon];
    if (flying.ticks >= lifetimeTicks) {
      if (fuseMetres > 0) {
        // Such shells burst by themselves before they could come down on friends.
        impacts.push({ place: position, normal: [0, 1, 0], surface: Surface.air, material: null, weapon });
      }
      return false;
    }
    flying.bullet = flying.next;
    flying.next = flown(flying.bullet);
    flying.ticks += 1;
    const way = { from: flying.bullet.position, to: flying.next.position, fuse: fuseMetres };
    const met = firstMet(this.#world, scenery, flying.shooterId, way);
    if (met !== null) {
      impacts.push({ ...met, weapon });
    }
    return met === null;
  }
}
