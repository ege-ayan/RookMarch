import { BLOCK_METRES, CHUNK_BLOCKS, CHUNK_COUNT, chunkPlaceOf } from "@rookmarch/shared/world/dimensions";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { BufferAttribute, BufferGeometry, Group, type Material, Mesh, Sphere, Vector3 } from "three";

import type { ChunkMesh } from "./chunk-mesh.ts";
import { chunkVolume } from "./chunk-volume.ts";
import type { MeshWorkers } from "./mesh-workers.ts";
import { cornerOf, mergeChunks, TILE_CHUNKS, type TileMesh, tileOf } from "./tile-mesh.ts";

/** Blocks are read on the main thread, for so long in each frame: longer while nothing is there to be seen yet. */
const FRAME_MS = { loading: 12, playing: 3 } as const;
/** Each tile that is put together costs up to a millisecond. */
const TILES_PER_FRAME = 4;

/** The world's blocks. Tiles appear one by one as their chunks are built. */
export class ChunksView {
  readonly group = new Group();
  readonly #workers: MeshWorkers;
  readonly #material: Material;
  readonly #isComplete = Promise.withResolvers<undefined>();
  #world: VoxelWorld;
  #isLoading = true;
  #hasChanged = false;
  /** What each chunk of a tile looks like, for all that have any visible face. */
  readonly #parts = new Map<number, Map<number, ChunkMesh>>();
  readonly #meshes = new Map<number, Mesh>();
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

  get meshes(): Iterable<Mesh> {
    return this.#meshes.values();
  }

  /** Whether other tiles have been put up since this was asked last. */
  takeChange(): boolean {
    const hasChanged = this.#hasChanged;
    this.#hasChanged = false;
    return hasChanged;
  }

  /** Settles once every chunk of the world is shown. */
  async complete(): Promise<void> {
    await this.#isComplete.promise;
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

  /** Call for every frame. */
  refresh(): void {
    const end = performance.now() + (this.#isLoading ? FRAME_MS.loading : FRAME_MS.playing);
    for (const chunk of this.#stale) {
      this.#stale.delete(chunk);
      this.#build(chunk);
      if (performance.now() > end) {
        break;
      }
    }
    this.#assemble();
    if (this.#isLoading && this.#stale.size + this.#underway.size + this.#loose.size === 0) {
      this.#isLoading = false;
      this.#isComplete.resolve(undefined);
    }
  }

  dispose(): void {
    for (const { geometry } of this.#meshes.values()) {
      geometry.dispose();
    }
    this.#meshes.clear();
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
      this.#show(tile, parts === undefined || parts.size === 0 ? null : geometryOf(mergeChunks(tile, parts)));
    }
  }

  #show(tile: number, geometry: BufferGeometry | null): void {
    this.#hasChanged = true;
    const shown = this.#meshes.get(tile);
    if (shown !== undefined) {
      shown.geometry.dispose();
      if (geometry !== null) {
        shown.geometry = geometry;
        return;
      }
      this.group.remove(shown);
      this.#meshes.delete(tile);
    } else if (geometry !== null) {
      const mesh = meshAt(tile, geometry, this.#material);
      this.group.add(mesh);
      this.#meshes.set(tile, mesh);
    }
  }
}

function meshAt(tile: number, geometry: BufferGeometry, material: Material): Mesh {
  const mesh = new Mesh(geometry, material);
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
