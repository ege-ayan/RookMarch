import type { Position } from "@rookmarch/shared/movement/collision";
import { BLOCK_METRES, CHUNK_BLOCKS, CHUNK_COUNT, chunkNumber, chunkPlaceOf } from "@rookmarch/shared/world/dimensions";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { Box3, BufferAttribute, BufferGeometry, Group, type Material, Matrix4, Mesh, Sphere, Vector3 } from "three";

import type { ChunkMesh } from "./chunk-mesh.ts";
import { chunkVolume } from "./chunk-volume.ts";
import type { MeshWorkers } from "./mesh-workers.ts";
import { directionsTowards, runsWith, SHADED } from "./runs.ts";
import { cornerOf, mergeChunks, TILE_CHUNKS, type TileMesh, tileOf } from "./tile-mesh.ts";

/** Blocks are read on the main thread, for so long in each frame: longer while nothing is there to be seen yet. */
const FRAME_MS = { loading: 12, playing: 3 } as const;
/** The world is there to be played in once everything this near is shown. The rest comes while the player looks around. */
const NEAR_METRES = 200;
/** The share that is told while the last chunks are still put together. */
const ALMOST_ALL = 0.99;
/** After this many metres it is looked again at what is nearest. */
const TURN_METRES = 40;
/** Each tile that is put together costs up to a millisecond. */
const TILES_PER_FRAME = 4;
/** Fewer than this are built within a few frames, in any order. */
const SORTED_FROM = 300;

const TO_METRES = new Matrix4().makeScale(BLOCK_METRES, BLOCK_METRES, BLOCK_METRES);

/** A tile that is shown. `box` is what it takes up, in metres. */
type Tile = { mesh: Mesh; runs: readonly number[]; box: Box3 };

/** The world's blocks. Tiles appear one by one as their chunks are built. */
export class ChunksView {
  readonly group = new Group();
  readonly #workers: MeshWorkers;
  readonly #material: Material;
  /** Where everything was put in order from, eastwards and southwards. */
  #middle: readonly [x: number, z: number] | null = null;
  #world: VoxelWorld;
  #isLoading = true;
  /** How many chunks are near where it was last put in order from. */
  #nearCount = CHUNK_COUNT;
  /** Where other tiles have been put up, by tile. */
  readonly #changes = new Map<number, Box3>();
  /** What each chunk of a tile looks like, for all that have any visible face. */
  readonly #parts = new Map<number, Map<number, ChunkMesh>>();
  readonly #tiles = new Map<number, Tile>();
  /** How often each chunk has been built. An older mesh may arrive after a newer one. */
  readonly #builds = new Map<number, number>();
  readonly #stale = new Set(Array.from({ length: CHUNK_COUNT }, (_, chunk) => chunk));
  /** The chunks that the workers are busy with. */
  readonly #underway = new Set<number>();
  /** Tiles whose chunks have changed since they were put together. */
  readonly #loose = new Set<number>();

  constructor(world: VoxelWorld, material: Material, workers: MeshWorkers) {
    this.#world = world;
    this.#material = material;
    this.#workers = workers;
    this.group.scale.setScalar(BLOCK_METRES);
  }

  get meshes(): readonly Mesh[] {
    return Array.from(this.#tiles.values(), ({ mesh }) => mesh);
  }

  /** The parts of the world where other blocks are shown than when this was asked last. */
  takeChanges(): readonly Box3[] {
    const changes = Array.from(this.#changes.values());
    this.#changes.clear();
    return changes;
  }

  /** Draws only what can be seen from there. */
  turnTo(eyes: Position): void {
    for (const tile of this.#tiles.values()) {
      drawOnly(tile, directionsTowards(eyes, tile.box));
    }
  }

  /** Draws only what the sun does not reach. */
  turnFromSun(): void {
    for (const tile of this.#tiles.values()) {
      drawOnly(tile, SHADED);
    }
  }

  /** How much of what is around the eyes is shown, from 0 to 1. It is 1 from the first time that all of it is. */
  get shownShare(): number {
    const built = CHUNK_COUNT - this.#stale.size - this.#underway.size;
    return this.#isLoading ? Math.min(ALMOST_ALL, built / this.#nearCount) : 1;
  }

  /** From now on shows this world, which must have the same blocks as the one before. */
  follow(world: VoxelWorld): void {
    this.#world = world;
  }

  /** Has chunks built anew in the coming frames, as the world has changed there. */
  spoil(chunks: Iterable<number>): void {
    for (const chunk of chunks) {
      this.#stale.add(chunk);
    }
  }

  /** Call for every frame, with where it is seen from. */
  refresh([x, , z]: Position): void {
    this.#sort(x, z);
    const end = performance.now() + (this.#isLoading ? FRAME_MS.loading : FRAME_MS.playing);
    for (const chunk of this.#stale) {
      this.#stale.delete(chunk);
      this.#build(chunk);
      if (performance.now() > end) {
        break;
      }
    }
    this.#assemble();
    if (this.#isLoading && !this.#isWaitingNear(x, z)) {
      this.#isLoading = false;
    }
  }

  /** The nearest come first. Changes always do, as they are only added to an order that is worked off by then. */
  #sort(x: number, z: number): void {
    const [middleX, middleZ] = this.#middle ?? [Number.POSITIVE_INFINITY, 0];
    if (this.#stale.size < SORTED_FROM || Math.hypot(x - middleX, z - middleZ) < TURN_METRES) {
      return;
    }
    this.#middle = [x, z];
    const all = Array.from(this.#stale, (chunk) => ({ chunk, metres: metresTo(chunk, x, z) }));
    this.#nearCount = all.filter(({ metres }) => metres < NEAR_METRES).length;
    this.#stale.clear();
    for (const { chunk } of all.toSorted((one, other) => one.metres - other.metres)) {
      this.#stale.add(chunk);
    }
  }

  #isWaitingNear(x: number, z: number): boolean {
    const isNear = (chunk: number): boolean => metresTo(chunk, x, z) < NEAR_METRES;
    // They are in order, so the first says it for all.
    const [next] = this.#stale;
    return (
      (next !== undefined && isNear(next)) ||
      Array.from(this.#underway).some(isNear) ||
      Array.from(this.#loose, (tile) => chunkNumber(cornerOf(tile))).some(isNear)
    );
  }

  dispose(): void {
    for (const { geometry } of this.meshes) {
      geometry.dispose();
    }
    this.#tiles.clear();
    this.#builds.clear();
  }

  #build(chunk: number): void {
    const build = (this.#builds.get(chunk) ?? 0) + 1;
    this.#builds.set(chunk, build);
    const volume = chunkVolume(this.#world, chunkPlaceOf(chunk));
    if (volume === null) {
      this.#underway.delete(chunk);
      this.#take(chunk, null);
      return;
    }
    this.#underway.add(chunk);
    this.#workers.build(volume, (mesh) => {
      if (this.#builds.get(chunk) === build) {
        this.#underway.delete(chunk);
        this.#take(chunk, mesh.indices.length > 0 ? mesh : null);
      }
    });
  }

  /** Null for a chunk without any visible face. */
  #take(chunk: number, mesh: ChunkMesh | null): void {
    const tile = tileOf(chunk);
    const parts = this.#parts.get(tile) ?? new Map<number, ChunkMesh>();
    const hadFaces = parts.delete(chunk);
    if (mesh !== null) {
      parts.set(chunk, mesh);
    }
    this.#parts.set(tile, parts);
    if (hadFaces || mesh !== null) {
      this.#loose.add(tile);
    }
  }

  /** Puts tiles together whose chunks have all arrived. */
  #assemble(): void {
    const waiting = new Set(Array.from(this.#underway, tileOf));
    const ready = Array.from(this.#loose).filter((tile) => !waiting.has(tile));
    for (const tile of ready.slice(0, TILES_PER_FRAME)) {
      this.#loose.delete(tile);
      const parts = this.#parts.get(tile);
      this.#show(tile, parts === undefined || parts.size === 0 ? null : mergeChunks(tile, parts));
    }
  }

  /** Null for a tile without any visible face. */
  #show(number: number, tile: TileMesh | null): void {
    const before = this.#tiles.get(number);
    before?.mesh.geometry.dispose();
    const box = tile === null ? new Box3() : boxOf(number, tile);
    this.#changes.set(
      number,
      box
        .clone()
        .union(before?.box ?? box)
        .union(this.#changes.get(number) ?? box),
    );
    if (tile === null) {
      before?.mesh.removeFromParent();
      this.#tiles.delete(number);
      return;
    }
    const mesh = before?.mesh ?? meshAt(number, this.#material);
    mesh.geometry = geometryOf(tile);
    this.group.add(mesh);
    this.#tiles.set(number, { mesh, runs: tile.runs, box });
  }
}

function drawOnly({ mesh, runs }: Tile, directions: number): void {
  const [first, end] = runsWith(directions);
  const start = runs[first] ?? 0;
  mesh.geometry.setDrawRange(start, (runs[end] ?? start) - start);
}

function boxOf(tile: number, { lowest, highest }: TileMesh): Box3 {
  const [x, , z] = cornerOf(tile);
  return new Box3(
    new Vector3(x * CHUNK_BLOCKS, lowest, z * CHUNK_BLOCKS),
    new Vector3((x + TILE_CHUNKS) * CHUNK_BLOCKS, highest, (z + TILE_CHUNKS) * CHUNK_BLOCKS),
  ).applyMatrix4(TO_METRES);
}

/** From a place to the middle of a chunk, seen from above. */
function metresTo(chunk: number, x: number, z: number): number {
  const [chunkX, , chunkZ] = chunkPlaceOf(chunk);
  const side = CHUNK_BLOCKS * BLOCK_METRES;
  return Math.hypot((chunkX + 0.5) * side - x, (chunkZ + 0.5) * side - z);
}

function meshAt(tile: number, material: Material): Mesh {
  const mesh = new Mesh(undefined, material);
  mesh.position.set(...cornerOf(tile)).multiplyScalar(CHUNK_BLOCKS);
  mesh.updateMatrix();
  mesh.matrixAutoUpdate = false;
  return mesh;
}

function geometryOf({ corners, surfaces, indices, lowest, highest }: TileMesh): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute("corner", new BufferAttribute(corners, 4));
  geometry.setAttribute("surface", new BufferAttribute(surfaces, 4));
  geometry.setIndex(new BufferAttribute(indices, 1));
  const half = (TILE_CHUNKS * CHUNK_BLOCKS) / 2;
  const middle = new Vector3(half, (lowest + highest) / 2, half);
  geometry.boundingSphere = new Sphere(middle, Math.hypot(half, half, (highest - lowest) / 2));
  return geometry;
}
