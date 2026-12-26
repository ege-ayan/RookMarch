import { BLOCK_METRES, CHUNK_BLOCKS, WORLD_CHUNKS } from "@rookmarch/shared/world/dimensions";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { BufferAttribute, BufferGeometry, Group, type Material, Mesh, Sphere, Vector3 } from "three";

import type { ChunkMesh } from "./chunk-mesh.ts";
import { type ChunkPlace, chunkVolume } from "./chunk-volume.ts";
import { MeshWorkers } from "./mesh-workers.ts";

/** The world's blocks. Chunks appear one by one as their meshes are built. */
export class ChunksView {
  readonly group = new Group();
  readonly #workers = new MeshWorkers();
  readonly #material: Material;
  readonly #isComplete: Promise<void>;

  constructor(world: VoxelWorld, material: Material) {
    this.#material = material;
    this.group.scale.setScalar(BLOCK_METRES);
    this.#isComplete = this.#build(world);
  }

  /** Settles once every chunk of the world is shown. */
  complete(): Promise<void> {
    return this.#isComplete;
  }

  dispose(): void {
    this.#workers.dispose();
    this.group.traverse((object) => {
      if (object instanceof Mesh && object.geometry instanceof BufferGeometry) {
        object.geometry.dispose();
      }
    });
    this.#material.dispose();
  }

  async #build(world: VoxelWorld): Promise<void> {
    await Promise.all(
      allPlaces().flatMap((place) => {
        const volume = chunkVolume(world, place);
        return volume === null ? [] : [this.#add(place, volume)];
      }),
    );
  }

  #add(place: ChunkPlace, volume: Uint8Array<ArrayBuffer>): Promise<void> {
    return new Promise((resolve) => {
      this.#workers.build(volume, (mesh) => {
        if (mesh.indices.length > 0) {
          const chunk = new Mesh(geometryOf(mesh), this.#material);
          chunk.position.set(place[0], place[1], place[2]).multiplyScalar(CHUNK_BLOCKS);
          chunk.updateMatrix();
          chunk.matrixAutoUpdate = false;
          this.group.add(chunk);
        }
        resolve();
      });
    });
  }
}

function allPlaces(): ChunkPlace[] {
  const { x, y, z } = WORLD_CHUNKS;
  return Array.from({ length: x * y * z }, (_, index): ChunkPlace => {
    return [index % x, Math.floor(index / (x * z)), Math.floor(index / x) % z];
  });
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
