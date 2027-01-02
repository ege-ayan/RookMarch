import { type ThrownWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Bullet } from "@rookmarch/shared/combat/bullet";
import type { FoundWeapon } from "@rookmarch/shared/combat/soldier";
import { type Stage, supplySites } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import { CrateKind, type CratePose } from "@rookmarch/shared/protocol/poses";
import type { Team } from "@rookmarch/shared/team";
import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";
import type { Block, VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import { Blazes } from "./blazes.ts";
import { Clouds } from "./clouds.ts";
import { type BoxKind, Crates } from "./crates.ts";
import { DroppedWeapons } from "./dropped-weapons.ts";
import type { Fighter } from "./fighter.ts";
import { Fortifications, type Obstacles } from "./fortifications.ts";
import { Lookouts } from "./lookouts.ts";
import { Mines } from "./mines.ts";
import type { Combatant, Injury, Shooter } from "./projectiles.ts";
import { Strikes } from "./strikes.ts";

/** Everybody. `soldiers` are the fighters who can be hit, and `foes` are none of them. */
export type Present = { fighters: readonly Fighter[]; soldiers: readonly Combatant[]; foes: readonly Combatant[] };

/** What there is to do harm with. */
export type Fire = {
  hasFriendlyFire: boolean;
  injure: (injury: Injury) => void;
  /** Lets something burst there. */
  explodeFor: (shooter: Shooter, weapon: Weapon, place: Position) => void;
  /** Lets something fly that leaves nobody's hand. */
  fireFor: (shooter: Shooter, bullet: Bullet) => void;
};

/** What everyone must be told of where it has come to rest. */
const SEEN_FROM_AFAR: ReadonlySet<Weapon> = new Set<ThrownWeapon>([Weapon.smokeGrenade, Weapon.signalSmoke]);

/** What stands about for the whole team when it is thrown. */
const BOXES: ReadonlyMap<Weapon, BoxKind> = new Map<Weapon, BoxKind>([
  [Weapon.ammoBox, CrateKind.ammunition],
  [Weapon.medicineBox, CrateKind.medicine],
]);

/** Everything that soldiers do for their team besides shooting. */
export class FieldWork {
  readonly #world: VoxelWorld;
  readonly #crates: Crates;
  readonly #mines = new Mines();
  readonly #strikes = new Strikes();
  readonly #blazes = new Blazes();
  readonly #clouds = new Clouds();
  readonly #fortifications: Fortifications;
  readonly #lookouts: Lookouts;
  readonly dropped = new DroppedWeapons();
  #count = 0;

  constructor(stage: Stage) {
    this.#world = stage.world;
    this.#crates = new Crates(supplySites(stage));
    this.#fortifications = new Fortifications(stage);
    this.#lookouts = new Lookouts(stage.world, this.#clouds);
  }

  /** Everything that somebody has set down. */
  get crates(): CratePose[] {
    const mines = this.#mines.all.flatMap(({ id, owner: { team }, place }): CratePose[] => {
      return team === null ? [] : [{ id, kind: CrateKind.mine, team, place }];
    });
    return [...this.#crates.poses, ...mines];
  }

  isMarked(id: number, tick: number): boolean {
    return this.#lookouts.isMarked(id, tick);
  }

  /** The enemies of these know for a moment where they are. */
  reveal(ids: readonly number[], tick: number): void {
    for (const id of ids) {
      this.#lookouts.mark(id, tick);
    }
  }

  isSmokeBetween(from: Position, to: Position): boolean {
    return this.#clouds.isBetween(from, to);
  }

  /** What was thrown has come to rest there. True when everyone must be told of it. */
  land(shooter: Shooter, weapon: Weapon, place: Position, tick: number): boolean {
    const { id, team } = shooter;
    if (SEEN_FROM_AFAR.has(weapon)) {
      this.#clouds.add(place, tick);
    }
    if (weapon === Weapon.signalSmoke) {
      this.#strikes.order(shooter, place, tick);
    }
    if (team !== null) {
      this.#setDown({ id, team }, shooter, weapon, this.#onGround(place), tick);
    }
    return SEEN_FROM_AFAR.has(weapon);
  }

  #setDown(owner: { id: number; team: Team }, shooter: Shooter, weapon: Weapon, place: Position, tick: number): void {
    if (weapon === Weapon.bouncingMine) {
      this.#mines.lay(this.#newId(), shooter, place, tick);
    }
    const crate = BOXES.get(weapon);
    if (crate !== undefined) {
      this.#crates.add(this.#newId(), crate, owner, place, tick);
    }
  }

  #newId(): number {
    this.#count = (this.#count + 1) % 0x1_00;
    return this.#count;
  }

  /** Somebody lets go of a weapon there. */
  leave(weapon: FoundWeapon, { place, yaw }: { place: Position; yaw: number }, tick: number): void {
    this.dropped.drop(weapon, this.#onGround(place), yaw, tick);
  }

  /** The ground burns where a bottle has broken. */
  ignite(arsonist: Shooter, place: Position, tick: number): void {
    this.#blazes.add(arsonist, this.#onGround(place), tick);
  }

  /** Lets a soldier put up a wall. Returns every block that this changes, none where there is no room. */
  build({ id, look, soldier }: Fighter, obstacles: Obstacles): Block[] {
    return this.#fortifications.build({ id, feet: soldier.body.feet, yaw: look.yaw }, obstacles);
  }

  /** The ground has changed. */
  settle(): void {
    const onGround = (place: Position): Position => this.#onGround(place);
    this.#crates.settle(onGround);
    this.#mines.settle(onGround);
    this.dropped.settle(onGround);
  }

  forget(id: number): void {
    this.#lookouts.forget(id);
  }

  step(tick: number, { fighters, soldiers, foes }: Present, fire: Fire): void {
    this.#clouds.step(tick);
    this.dropped.step(tick);
    this.#crates.step(tick, fighters);
    this.#lookouts.step(tick, fighters, soldiers);
    this.#strikes.step(tick, fire);
    this.#mines.step(tick, [...soldiers, ...foes], fire);
    this.#blazes.step(tick, [...soldiers, ...foes], fire);
  }

  #onGround([x, y, z]: Position): Position {
    const [blockX, blockZ] = [Math.floor(x / BLOCK_METRES), Math.floor(z / BLOCK_METRES)];
    let block = Math.floor(y / BLOCK_METRES + 0.1);
    while (block > 0 && !this.#world.isSolidAt(blockX, block - 1, blockZ)) {
      block -= 1;
    }
    return [x, block * BLOCK_METRES, z];
  }
}
