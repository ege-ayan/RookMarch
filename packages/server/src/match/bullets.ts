import { BULLET_LIFETIME_TICKS, type Bullet, flown } from "@rookmarch/shared/combat/bullet";
import { type BodyPart, firstBodyPart, type Target } from "@rookmarch/shared/combat/hit-boxes";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { Team } from "@rookmarch/shared/team";
import { firstBlock, placeBetween } from "@rookmarch/shared/world/raycast";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

/** A quarter of a second: how far back in time a shot is judged by what its shooter saw. */
const MAX_REWIND_TICKS = 15;

export type Shooter = { id: number; team: Team };

/** Someone alive in the match. */
export type Combatant = Target & Shooter;

export type BulletHit = { shooter: Shooter; firedFrom: Position; victimId: number; part: BodyPart; metres: number };

type Flying = { bullet: Bullet; shooter: Shooter; firedFrom: Position; ticksLeft: number };

/** All bullets in the air, and where everyone was in the last quarter of a second. */
export class Bullets {
  readonly #world: VoxelWorld;
  /** Everyone alive at each of the last ticks, the newest last. */
  #past: { tick: number; combatants: readonly Combatant[] }[] = [];
  #flying: Flying[] = [];

  constructor(world: VoxelWorld) {
    this.#world = world;
  }

  /** Moves all bullets by a tick, among everyone as they are now. Returns who was hit. */
  step(tick: number, combatants: readonly Combatant[]): BulletHit[] {
    this.#past = [...this.#past, { tick, combatants }].slice(-MAX_REWIND_TICKS - 1);
    const hits: BulletHit[] = [];
    this.#flying = this.#flying.filter((flying) => this.#fly(flying, combatants, hits));
    return hits;
  }

  /**
   * Fires a bullet at what the shooter saw. It starts at that moment of the past and has caught up
   * with the present when this returns. Returns whom it hit on the way.
   */
  fire(shooter: Shooter, bullet: Bullet, seenTick: number): BulletHit[] {
    const flying = { bullet, shooter, firedFrom: bullet.position, ticksLeft: BULLET_LIFETIME_TICKS };
    const hits: BulletHit[] = [];
    const seen = this.#past.filter(({ tick }) => tick >= Math.round(seenTick));
    if (seen.every(({ combatants }) => this.#fly(flying, combatants, hits))) {
      this.#flying.push(flying);
    }
    return hits;
  }

  /** Moves a bullet by a tick. False when that was its last. */
  #fly(flying: Flying, combatants: readonly Combatant[], hits: BulletHit[]): boolean {
    const from = flying.bullet.position;
    flying.bullet = flown(flying.bullet);
    flying.ticksLeft -= 1;
    const to = flying.bullet.position;
    let share = firstBlock(this.#world, from, to)?.share ?? 1;
    const isStopped = share < 1;
    let struck: { victim: Combatant; part: BodyPart } | null = null;
    for (const combatant of combatants) {
      const hit = combatant.team === flying.shooter.team ? null : firstBodyPart(combatant, from, to);
      if (hit !== null && hit.share < share) {
        share = hit.share;
        struck = { victim: combatant, part: hit.part };
      }
    }
    if (struck === null) {
      return !isStopped && flying.ticksLeft > 0;
    }
    const { shooter, firedFrom } = flying;
    const place = placeBetween(from, to, share);
    const metres = Math.hypot(place[0] - firedFrom[0], place[1] - firedFrom[1], place[2] - firedFrom[2]);
    hits.push({ shooter, firedFrom, victimId: struck.victim.id, part: struck.part, metres });
    return false;
  }
}
