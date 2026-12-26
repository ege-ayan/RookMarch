import { COLUMN_METRES, GROUND_MIDDLE } from "@rookmarch/shared/maps/landscape";
import { BLOCK_METRES, WORLD_BLOCKS } from "@rookmarch/shared/world/dimensions";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { solidMaterial } from "../solid/solid-material.ts";
import { addFace, type LandMesh, landMesh } from "./land-mesh.ts";

/**
 * How the land is drawn near and far: how many columns make a cell and how many cells a tile, and how
 * far it reaches from the middle of the map, in metres.
 */
const NEAR = { columnsPerCell: 1, cells: 16, reach: 384 } as const;
const FAR = { columnsPerCell: 4, cells: 13, reach: 832 } as const;

const RIM_COLOR = "#70583c";
/** The rim of the world of blocks is drawn from this far below its top, in metres. */
const RIM_DEPTH = 4;

/** The land around the world of blocks, which can only be flown over. */
export class OutskirtsView {
  readonly group = new Group();
  readonly meshes: Mesh[] = [];
  readonly #material: ShaderMaterial;

  constructor(world: VoxelWorld, haze: Haze) {
    this.#material = solidMaterial(haze);
    this.#addTiles(NEAR, WORLD_BLOCKS.x * BLOCK_METRES * 0.5);
    this.#addTiles(FAR, NEAR.reach);
    this.#add(rimMesh(world));
  }

  dispose(): void {
    for (const { geometry } of this.meshes) {
      geometry.dispose();
    }
    this.#material.dispose();
  }

  /** Adds everything from `inner` to `reach` metres from the middle. */
  #addTiles({ columnsPerCell, cells, reach }: typeof NEAR | typeof FAR, inner: number): void {
    const cellMetres = columnsPerCell * COLUMN_METRES;
    const firstCell = Math.round((GROUND_MIDDLE - reach) / cellMetres);
    const tiles = Math.round((reach * 2) / (cells * cellMetres));
    const isLeftOut = (x: number, z: number): boolean =>
      Math.max(Math.abs(x - GROUND_MIDDLE), Math.abs(z - GROUND_MIDDLE)) < inner;
    for (let index = 0; index < tiles ** 2; index += 1) {
      const [column, row] = [index % tiles, Math.floor(index / tiles)];
      const first = [firstCell + column * cells, firstCell + row * cells] as const;
      this.#add(landMesh({ first, cells, columnsPerCell }, isLeftOut));
    }
  }

  #add({ positions, normals, colors, indices }: LandMesh): void {
    if (indices.length === 0) {
      return;
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
    geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
    geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    const mesh = new Mesh(geometry, this.#material);
    this.group.add(mesh);
    this.meshes.push(mesh);
  }
}

/** The outer faces of the world of blocks, which its chunks leave out as nobody on foot can see them. */
function rimMesh(world: VoxelWorld): LandMesh {
  const mesh: LandMesh = { positions: [], normals: [], colors: [], indices: [] };
  const [width, depth] = [WORLD_BLOCKS.x * BLOCK_METRES, WORLD_BLOCKS.z * BLOCK_METRES];
  for (let block = 0; block < WORLD_BLOCKS.x; block += 1) {
    const [from, to] = [block * BLOCK_METRES, (block + 1) * BLOCK_METRES];
    const north = world.topAt(block, 0) * BLOCK_METRES;
    const south = world.topAt(block, WORLD_BLOCKS.z - 1) * BLOCK_METRES;
    const west = world.topAt(0, block) * BLOCK_METRES;
    const east = world.topAt(WORLD_BLOCKS.x - 1, block) * BLOCK_METRES;
    const wall = (a: readonly [number, number], b: readonly [number, number], top: number) =>
      [
        [a[0], top, a[1]],
        [a[0], top - RIM_DEPTH, a[1]],
        [b[0], top - RIM_DEPTH, b[1]],
        [b[0], top, b[1]],
      ] as const;
    addFace(mesh, wall([to, 0], [from, 0], north), [0, 0, -1], RIM_COLOR);
    addFace(mesh, wall([from, depth], [to, depth], south), [0, 0, 1], RIM_COLOR);
    addFace(mesh, wall([0, from], [0, to], west), [-1, 0, 0], RIM_COLOR);
    addFace(mesh, wall([width, to], [width, from], east), [1, 0, 0], RIM_COLOR);
  }
  return mesh;
}
