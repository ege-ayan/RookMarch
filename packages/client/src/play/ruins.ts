import { ARSENAL } from "@rookmarch/shared/combat/arsenal";
import { type Breach, shatter, takeOut } from "@rookmarch/shared/destruction/shatter";
import type { ChunkChanges } from "@rookmarch/shared/protocol/chunk-changes";
import type { BurstNews, ChunkChecksum, CrushNews } from "@rookmarch/shared/protocol/server-message";
import { crushedOnTheMove } from "@rookmarch/shared/vehicles/footprint";
import type { TankState } from "@rookmarch/shared/vehicles/tank";
import { Material } from "@rookmarch/shared/world/material";
import type { Block, VoxelWorld } from "@rookmarch/shared/world/voxel-world";

export type RuinsEvents = {
  /** These chunks were replaced as a whole. */
  replaced: (chunks: readonly number[]) => void;
  /** The server must say again how this chunk has changed. */
  isAstray: (chunk: number) => void;
  /** The player's own tank breaks through these blocks, as far as this computer knows. */
  foreseen: (breach: Breach) => void;
  /** These blocks stand after all. */
  mistaken: (blocks: readonly Block[]) => void;
};

/** What the player's tank has broken by a command that the server has not answered yet. */
type Foreseen = Breach & { sequence: number };

/**
 * Changes this computer's world exactly as the server's changes. Needs all news in the order they were sent.
 * What the player's own tank breaks is broken here at once, or the tank could not be predicted.
 */
export class Ruins {
  readonly #world: VoxelWorld;
  readonly #events: RuinsEvents;
  /** Oldest first. */
  #foreseen: Foreseen[] = [];
  /** The blocks among these that the player has seen break. */
  readonly #seen = new Set<string>();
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
    this.#foreseen = [];
    this.#seen.clear();
    this.#events.replaced(this.#world.repair());
  }

  burst({ weapon, place }: Pick<BurstNews, "weapon" | "place">): Breach {
    return this.#asOnServer(() => shatter(this.#world, place, ARSENAL[weapon].blast?.power ?? 0));
  }

  /** Returns only what the player has not seen break already. */
  crush({ places }: Pick<CrushNews, "places">): Breach {
    const breach = this.#asOnServer(() => {
      return takeOut(
        this.#world,
        places.map((place) => ({ place, material: this.#world.materialAt(...place) })),
      );
    });
    const isNew = (block: Block): boolean => !this.#seen.delete(nameOf(block));
    return { broken: breach.broken.filter(isNew), fallen: breach.fallen.filter(isNew) };
  }

  build(blocks: readonly Block[]): void {
    this.#asOnServer(() => {
      this.#set(blocks);
    });
  }

  replace({ chunk, changes }: ChunkChanges): void {
    this.#asOnServer(() => {
      this.#world.setChanges(chunk, changes);
    });
    this.#events.replaced([chunk]);
  }

  check({ chunk, checksum }: ChunkChecksum): void {
    if (this.#asOnServer(() => this.#world.checksum(chunk)) !== checksum) {
      this.#replacements += 1;
      this.#events.isAstray(chunk);
    }
  }

  /** Breaks what the player's tank drives through by a command. */
  foresee(sequence: number, tank: TankState): void {
    const blocks = crushedOnTheMove(this.#world, tank);
    if (blocks.length === 0) {
      return;
    }
    const breach = takeOut(this.#world, blocks);
    this.#foreseen.push({ sequence, ...breach });
    const isNew = (block: Block): boolean => !this.#seen.has(nameOf(block));
    const news = { broken: breach.broken.filter(isNew), fallen: breach.fallen.filter(isNew) };
    for (const block of blocksOf(breach)) {
      this.#seen.add(nameOf(block));
    }
    if (blocksOf(news).length > 0) {
      this.#events.foreseen(news);
    }
  }

  /** The server has answered this command. What it has not broken by now, it never will. */
  settle(sequence: number): void {
    const wrong = this.#foreseen.filter((breach) => breach.sequence <= sequence);
    if (wrong.length > 0) {
      this.#restore();
      this.#foreseen = this.#foreseen.filter((breach) => breach.sequence > sequence);
      this.#takeAgain();
      this.#takeBack(wrong);
    }
  }

  /** Plays commands again that the server has not answered yet. They may break something else this time. */
  retrace(play: () => void): void {
    const before = this.#foreseen;
    this.#restore();
    this.#foreseen = [];
    play();
    this.#takeBack(before);
  }

  /** Shows again what stands of all this. */
  #takeBack(breaches: readonly Breach[]): void {
    const standing = breaches
      .flatMap(blocksOf)
      .filter(({ place }) => this.#world.materialAt(...place) !== Material.air);
    for (const block of standing) {
      this.#seen.delete(nameOf(block));
    }
    if (standing.length > 0) {
      this.#events.mistaken(standing);
    }
  }

  /** Does something to the world as the server knows it. */
  #asOnServer<Result>(change: () => Result): Result {
    this.#restore();
    const result = change();
    this.#takeAgain();
    return result;
  }

  #restore(): void {
    for (const breach of this.#foreseen.toReversed()) {
      this.#set(blocksOf(breach));
    }
  }

  /** What the server has broken in the meantime is foreseen no longer. */
  #takeAgain(): void {
    const isStanding = ({ place }: Block): boolean => this.#world.materialAt(...place) !== Material.air;
    this.#foreseen = this.#foreseen.flatMap(({ sequence, ...breach }) => {
      const [broken, fallen] = [breach.broken.filter(isStanding), breach.fallen.filter(isStanding)];
      this.#set([...broken, ...fallen].map(({ place }) => ({ place, material: Material.air })));
      return broken.length + fallen.length === 0 ? [] : [{ sequence, broken, fallen }];
    });
  }

  #set(blocks: readonly Block[]): void {
    for (const block of blocks) {
      this.#world.setBlock(block);
    }
  }
}

function blocksOf({ broken, fallen }: Breach): Block[] {
  return [...broken, ...fallen];
}

function nameOf({ place }: Block): string {
  return place.join(" ");
}
