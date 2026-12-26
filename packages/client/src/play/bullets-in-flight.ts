import { BULLET_LIFETIME_TICKS, type Bullet, flown, headingOf } from "@rookmarch/shared/combat/bullet";
import { firstBodyPart } from "@rookmarch/shared/combat/hit-boxes";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerPose } from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Material } from "@rookmarch/shared/world/material";
import { firstBlock, placeBetween } from "@rookmarch/shared/world/raycast";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

/** A bullet leaves the muzzle but flies along the line of sight. It has moved over to it by this many ticks. */
const JOINS_SIGHT_TICKS = 6;

/** Where a bullet ended. `material` is null for a body. */
export type Impact = { place: Position; normal: Position; material: Material | null };

export type Tracer = { place: Position; yaw: number; pitch: number };

type Flying = { bullet: Bullet; next: Bullet; shooterId: number; muzzleOffset: Position; ticks: number; end: number };

/** The bullets that are seen. They look right but hurt nobody: only the server decides on hits. */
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
    this.#flying.push({ bullet, next: bullet, shooterId, muzzleOffset, ticks: 0, end: BULLET_LIFETIME_TICKS });
  }

  /** Lets time pass among everyone who is shown. Returns what was struck. */
  advance(seconds: number, poses: readonly PlayerPose[]): Impact[] {
    const impacts: Impact[] = [];
    this.#remainder += seconds * TICKS_PER_SECOND;
    for (; this.#remainder >= 1; this.#remainder -= 1) {
      this.#flying = this.#flying.filter((flying) => this.#fly(flying, poses, impacts));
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
      return [{ place, ...headingOf(bullet) }];
    });
  }

  /** False when the bullet has ended. */
  #fly(flying: Flying, poses: readonly PlayerPose[], impacts: Impact[]): boolean {
    if (flying.ticks >= flying.end) {
      return false;
    }
    flying.bullet = flying.next;
    flying.next = flown(flying.bullet);
    flying.ticks += 1;
    const [from, to] = [flying.bullet.position, flying.next.position];
    const block = firstBlock(this.#world, from, to);
    let share = block?.share ?? 1;
    let isBody = false;
    for (const pose of poses) {
      const hit = pose.isAlive && pose.id !== flying.shooterId ? firstBodyPart(pose, from, to) : null;
      if (hit !== null && hit.share < share) {
        share = hit.share;
        isBody = true;
      }
    }
    if (block === null && !isBody) {
      return true;
    }
    const { yaw } = headingOf(flying.bullet);
    impacts.push({
      place: placeBetween(from, to, share),
      normal: isBody || block === null ? [Math.sin(yaw), 0, Math.cos(yaw)] : block.normal,
      material: isBody || block === null ? null : block.material,
    });
    return false;
  }
}
