import { ARSENAL } from "@rookmarch/shared/combat/arsenal";
import { type Breach, shatter } from "@rookmarch/shared/destruction/shatter";
import type { ChunkChanges } from "@rookmarch/shared/protocol/chunk-changes";
import type { BurstNews, ChunkChecksum } from "@rookmarch/shared/protocol/server-message";
import type { Block, VoxelWorld } from "@rookmarch/shared/world/voxel-world";

export type RuinsEvents = {
  /** These chunks were replaced as a whole. */
  replaced: (chunks: readonly number[]) => void;
  /** The server must say again how this chunk has changed. */
  isAstray: (chunk: number) => void;
};

/** Changes this computer's world exactly as the server's changes. Needs all news in the order they were sent. */
export class Ruins {
  readonly #world: VoxelWorld;
  readonly #events: RuinsEvents;
  #replacements = 0;

  constructor(world: VoxelWorld, events: RuinsEvents) {
    this.#world = world;
    this.#events = events;
  }

  /** How many chunks turned out to differ from the server's. */
  get replacements(): number {
    return this.#replacements;
  }

  /** Forgets the last match. */
  rebuild(): void {
    this.#events.replaced(this.#world.repair());
  }

  burst({ weapon, place }: Pick<BurstNews, "weapon" | "place">): Breach {
    return shatter(this.#world, place, ARSENAL[weapon].blast?.power ?? 0);
  }

  build(blocks: readonly Block[]): void {
    for (const block of blocks) {
      this.#world.setBlock(block);
    }
  }

  replace({ chunk, changes }: ChunkChanges): void {
    this.#world.setChanges(chunk, changes);
    this.#events.replaced([chunk]);
  }

  check({ chunk, checksum }: ChunkChecksum): void {
    if (this.#world.checksum(chunk) !== checksum) {
      this.#replacements += 1;
      this.#events.isAstray(chunk);
    }
  }
}
