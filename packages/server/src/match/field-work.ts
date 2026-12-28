import { Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Stage } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { CratePose } from "@rookmarch/shared/protocol/poses";
import type { Block } from "@rookmarch/shared/world/voxel-world";

import { Clouds } from "./clouds.ts";
import { Crates } from "./crates.ts";
import type { Fighter } from "./fighter.ts";
import { Fortifications, type Obstacles } from "./fortifications.ts";
import { Lookouts } from "./lookouts.ts";
import type { Combatant, Shooter } from "./projectiles.ts";

/** Everything that soldiers do for their team besides shooting. */
export class FieldWork {
  readonly #crates: Crates;
  readonly #clouds = new Clouds();
  readonly #fortifications: Fortifications;
  readonly #lookouts: Lookouts;

  constructor(stage: Stage) {
    this.#crates = new Crates(stage.world);
    this.#fortifications = new Fortifications(stage);
    this.#lookouts = new Lookouts(stage.world, this.#clouds);
  }

  get crates(): CratePose[] {
    return this.#crates.poses;
  }

  isMarked(id: number, tick: number): boolean {
    return this.#lookouts.isMarked(id, tick);
  }

  isSmokeBetween(from: Position, to: Position): boolean {
    return this.#clouds.isBetween(from, to);
  }

  /** What was thrown has come to rest there. True when everyone must be told of it. */
  land({ id, team }: Shooter, weapon: Weapon, place: Position, tick: number): boolean {
    if (weapon === Weapon.ammoBox && team !== null) {
      this.#crates.add({ id, team }, place, tick);
      return false;
    }
    if (weapon === Weapon.smokeGrenade) {
      this.#clouds.add(place, tick);
    }
    return weapon === Weapon.smokeGrenade;
  }

  /** Lets a soldier put up a wall. Returns every block that this changes. */
  build(fighter: Fighter, obstacles: Obstacles): Block[] {
    const { id, look, soldier } = fighter;
    const changes =
      fighter.sandbags > 0 ? this.#fortifications.build({ id, feet: soldier.body.feet, yaw: look.yaw }, obstacles) : [];
    if (changes.length > 0) {
      fighter.sandbags -= 1;
    }
    return changes;
  }

  /** The ground has changed. */
  settle(): void {
    this.#crates.settle();
  }

  forget(id: number): void {
    this.#lookouts.forget(id);
  }

  step(tick: number, fighters: readonly Fighter[], combatants: readonly Combatant[]): void {
    this.#clouds.step(tick);
    this.#crates.step(tick, fighters);
    this.#lookouts.step(tick, fighters, combatants);
  }
}
