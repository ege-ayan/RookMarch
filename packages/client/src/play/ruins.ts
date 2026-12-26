import { ARSENAL } from "@rookmarch/shared/combat/arsenal";
import { type Breach, shatter } from "@rookmarch/shared/destruction/shatter";
import type { ChunkDamage } from "@rookmarch/shared/protocol/chunk-damage";
import type { BurstNews, ChunkChecksum } from "@rookmarch/shared/protocol/server-message";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

export type RuinsEvents = {
  /** These chunks were replaced as a whole. */
  replaced: (chunks: readonly number[]) => void;
  /** The server must say again what this chunk has lost. */
  isAstray: (chunk: number) => void;
};

/** Breaks this computer's world exactly as the server's breaks. Needs all news in the order they were sent. */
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

  replace({ chunk, runs }: ChunkDamage): void {
    this.#world.setDamage(chunk, runs);
    this.#events.replaced([chunk]);
  }

  check({ chunk, checksum }: ChunkChecksum): void {
    if (this.#world.checksum(chunk) !== checksum) {
      this.#replacements += 1;
      this.#events.isAstray(chunk);
    }
  }
}
