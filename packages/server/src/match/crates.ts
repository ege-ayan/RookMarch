import type { Position } from "@rookmarch/shared/movement/collision";
import type { CratePose } from "@rookmarch/shared/protocol/poses";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Team } from "@rookmarch/shared/team";
import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { Fighter } from "./fighter.ts";

const LIFETIME_TICKS = TICKS_PER_SECOND * 90;
/** How many times a box serves someone. */
const PORTIONS = 10;
const REACH_METRES = 2.5;
/** Nobody stands at a box and throws grenades without end. */
const PAUSE_TICKS = TICKS_PER_SECOND * 12;

type Crate = { id: number; ownerId: number; team: Team; place: Position; until: number; portions: number };

/** The boxes of ammunition that lie about. */
export class Crates {
  readonly #world: VoxelWorld;
  #crates: Crate[] = [];
  #count = 0;
  /** Until when each soldier has had enough. */
  readonly #servedUntil = new Map<number, number>();

  constructor(world: VoxelWorld) {
    this.#world = world;
  }

  get poses(): CratePose[] {
    return this.#crates.map(({ id, team, place }) => ({ id, team, place }));
  }

  /** Sets a box down. It takes the place of the last one by the same owner. */
  add({ id: ownerId, team }: { id: number; team: Team }, place: Position, tick: number): void {
    const others = this.#crates.filter((crate) => crate.ownerId !== ownerId);
    const standing = { place: this.#onGround(place), until: tick + LIFETIME_TICKS, portions: PORTIONS };
    this.#crates = [...others, { id: this.#count % 0x1_00, ownerId, team, ...standing }];
    this.#count += 1;
  }

  /** Lets the boxes sink to the ground, wherever that is after a blast. */
  settle(): void {
    this.#crates = this.#crates.map((crate) => ({ ...crate, place: this.#onGround(crate.place) }));
  }

  /** Serves everyone who needs something and stands near a box of their team. */
  step(tick: number, fighters: Iterable<Fighter>): void {
    this.#crates = this.#crates.filter(({ until, portions }) => until > tick && portions > 0);
    if (this.#crates.length === 0) {
      return;
    }
    for (const fighter of fighters) {
      const isServed = (this.#servedUntil.get(fighter.id) ?? 0) > tick;
      const crate = isServed ? undefined : this.#crates.find((near) => isInReach(near, fighter));
      if (crate !== undefined && fighter.resupply()) {
        crate.portions -= 1;
        this.#servedUntil.set(fighter.id, tick + PAUSE_TICKS);
      }
    }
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

function isInReach({ team, place, portions }: Crate, fighter: Fighter): boolean {
  const { feet } = fighter.soldier.body;
  const metres = Math.hypot(feet[0] - place[0], feet[1] - place[1], feet[2] - place[2]);
  const isFriend = fighter.team === team && fighter.isAlive && fighter.berth === null;
  return isFriend && portions > 0 && metres < REACH_METRES;
}
