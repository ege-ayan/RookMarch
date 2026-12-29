import { ARSENAL } from "@rookmarch/shared/combat/arsenal";
import { eyesOf, heldWeapon } from "@rookmarch/shared/combat/soldier";
import { directionOf } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { CROUCHED, STANDING } from "@rookmarch/shared/movement/player";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { firstBlock } from "@rookmarch/shared/world/raycast";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { Clouds } from "./clouds.ts";
import type { Fighter } from "./fighter.ts";
import type { Combatant } from "./projectiles.ts";

/** Snipers look this often. */
const LOOK_TICKS = 6;
const MARKED_TICKS = TICKS_PER_SECOND * 4;
/** How near to the cross hairs someone must be to be marked: so far, and this much more for each metre away. */
const NEAR = { metres: 0.7, perMetre: 0.012 } as const;
const SIGHT_METRES = 320;

/** Marks the enemies that snipers see through their scopes, for the whole team. */
export class Lookouts {
  readonly #world: VoxelWorld;
  readonly #clouds: Clouds;
  /** Until when each soldier is marked. */
  readonly #markedUntil = new Map<number, number>();

  constructor(world: VoxelWorld, clouds: Clouds) {
    this.#world = world;
    this.#clouds = clouds;
  }

  isMarked(id: number, tick: number): boolean {
    return (this.#markedUntil.get(id) ?? 0) > tick;
  }

  mark(id: number, tick: number): void {
    this.#markedUntil.set(id, tick + MARKED_TICKS);
  }

  /** Whoever dies is not marked any more when they come back. */
  forget(id: number): void {
    this.#markedUntil.delete(id);
  }

  step(tick: number, fighters: Iterable<Fighter>, combatants: readonly Combatant[]): void {
    if (tick % LOOK_TICKS !== 0) {
      return;
    }
    for (const sniper of fighters) {
      if (isLookingThroughScope(sniper)) {
        this.#look(sniper, combatants, tick + MARKED_TICKS);
      }
    }
  }

  #look({ team, look, soldier }: Fighter, combatants: readonly Combatant[], until: number): void {
    const eyes = eyesOf(soldier.body);
    const direction = directionOf(look.yaw, look.pitch);
    for (const enemy of combatants) {
      if (enemy.team !== team && this.#isSeen(eyes, direction, enemy)) {
        this.#markedUntil.set(enemy.id, until);
      }
    }
  }

  #isSeen(eyes: Position, look: Position, { feet: [x, y, z], isCrouched }: Combatant): boolean {
    const chest: Position = [x, y + (isCrouched ? CROUCHED : STANDING).height * 0.6, z];
    const way = [chest[0] - eyes[0], chest[1] - eyes[1], chest[2] - eyes[2]] as const;
    const metres = way[0] * look[0] + way[1] * look[1] + way[2] * look[2];
    const aside = Math.hypot(way[0] - look[0] * metres, way[1] - look[1] * metres, way[2] - look[2] * metres);
    const isNear = metres > 0 && metres < SIGHT_METRES && aside < NEAR.metres + metres * NEAR.perMetre;
    return isNear && firstBlock(this.#world, eyes, chest) === null && !this.#clouds.isBetween(eyes, chest);
  }
}

function isLookingThroughScope({ isAlive, berth, look, soldier: { arms } }: Fighter): boolean {
  const isReady = arms.drawTicks === 0 && arms.throwTicks === 0;
  return isAlive && berth === null && look.aim && isReady && ARSENAL[heldWeapon(arms)].hasScope;
}
