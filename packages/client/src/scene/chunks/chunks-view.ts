import {
  BLOCK_METRES,
  CHUNK_BLOCKS,
  CHUNK_COUNT,
  type ChunkPlace,
  chunkPlaceOf,
} from "@rookmarch/shared/world/dimensions";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { BufferAttribute, BufferGeometry, Group, type Material, Mesh, Sphere, Vector3 } from "three";

import type { ChunkMesh } from "./chunk-mesh.ts";
import { chunkVolume } from "./chunk-volume.ts";
import { MeshWorkers } from "./mesh-workers.ts";

/** More at once would hold up a frame, as the blocks are read on the main thread. */
const REBUILDS_PER_FRAME = 4;

/** The world's blocks. Chunks appear one by one as their meshes are built. */
export class ChunksView {
  readonly group = new Group();
  readonly #world: VoxelWorld;
  readonly #workers = new MeshWorkers();
  readonly #material: Material;
  readonly #isComplete: Promise<unknown>;
  readonly #meshes = new Map<number, Mesh>();
  /** How often each chunk has been built. An older mesh may arrive after a newer one. */
  readonly #builds = new Map<number, number>();
  readonly #stale = new Set<number>();

  constructor(world: VoxelWorld, material: Material) {
    this.#world = world;
    this.#material = material;
    this.group.scale.setScalar(BLOCK_METRES);
    this.#isComplete = Promise.all(Array.from({ length: CHUNK_COUNT }, (_, chunk) => this.#build(chunk)));
  }

  get meshes(): Iterable<Mesh> {
    return this.#meshes.values();
  }

  /** Settles once every chunk of the world is shown. */
  async complete(): Promise<void> {
    await this.#isComplete;
  }

  /** Has chunks built anew in the coming frames, as the world has changed there. */
  spoil(chunks: Iterable<number>): void {
    for (const chunk of chunks) {
      this.#stale.add(chunk);
    }
  }

  /** Call for every frame. */
  refresh(): void {
    for (const chunk of Array.from(this.#stale).slice(0, REBUILDS_PER_FRAME)) {
      this.#stale.delete(chunk);
      void this.#build(chunk);
    }
  }

  dispose(): void {
    this.#workers.dispose();
    for (const { geometry } of this.#meshes.values()) {
      geometry.dispose();
    }
    this.#material.dispose();
  }

  #build(chunk: number): Promise<void> {
    const build = (this.#builds.get(chunk) ?? 0) + 1;
    this.#builds.set(chunk, build);
    const volume = chunkVolume(this.#world, chunkPlaceOf(chunk));
    if (volume === null) {
      this.#show(chunk, null);
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      this.#workers.build(volume, (mesh) => {
        if (this.#builds.get(chunk) === build) {
          this.#show(chunk, mesh.indices.length > 0 ? geometryOf(mesh) : null);
        }
        resolve();
      });
    });
  }

  /** Null for a chunk without any visible face. */
  #show(chunk: number, geometry: BufferGeometry | null): void {
    const shown = this.#meshes.get(chunk);
    if (shown !== undefined) {
      shown.geometry.dispose();
      if (geometry !== null) {
        shown.geometry = geometry;
        return;
      }
      this.group.remove(shown);
      this.#meshes.delete(chunk);
    } else if (geometry !== null) {
      const mesh = meshAt(chunkPlaceOf(chunk), geometry, this.#material);
      this.group.add(mesh);
      this.#meshes.set(chunk, mesh);
    }
  }
}

function meshAt([x, y, z]: ChunkPlace, geometry: BufferGeometry, material: Material): Mesh {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z).multiplyScalar(CHUNK_BLOCKS);
  mesh.updateMatrix();
  mesh.matrixAutoUpdate = false;
  return mesh;
}

function geometryOf({ corners, surfaces, indices }: ChunkMesh): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute("corner", new BufferAttribute(corners, 4));
  geometry.setAttribute("surface", new BufferAttribute(surfaces, 4));
  geometry.setIndex(new BufferAttribute(indices, 1));
  const half = CHUNK_BLOCKS / 2;
  geometry.boundingSphere = new Sphere(new Vector3(half, half, half), half * Math.sqrt(3));
  return geometry;
}
