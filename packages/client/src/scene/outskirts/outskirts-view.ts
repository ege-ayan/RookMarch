import { COLUMN_METRES } from "@rookmarch/shared/maps/landscape";
import { BLOCK_METRES, WORLD_BLOCKS, WORLD_METRES } from "@rookmarch/shared/world/dimensions";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { solidMaterial } from "../solid/solid-material.ts";
import { addFace, type LandMesh, landMesh } from "./land-mesh.ts";

/** So far beyond the world of blocks something reaches, in metres. */
type Margin = { x: number; z: number };

/**
 * How the land is drawn near and far: how many columns make a cell and how many cells a tile, and how
 * far it reaches. Tiles must fill that without a remainder.
 */
const NEAR = { columnsPerCell: 1, cells: 32, beyond: { x: 192, z: 160 } } as const;
const FAR = { columnsPerCell: 4, cells: 16, beyond: { x: 640, z: 608 } } as const;
const NOTHING: Margin = { x: 0, z: 0 };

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
    this.#addTiles(world, NEAR, NOTHING);
    this.#addTiles(world, FAR, NEAR.beyond);
    this.#add(rimMesh(world));
  }

  dispose(): void {
    for (const { geometry } of this.meshes) {
      geometry.dispose();
    }
    this.#material.dispose();
  }

  /** Adds everything that is not within `inner`. */
  #addTiles(world: VoxelWorld, { columnsPerCell, cells, beyond }: typeof NEAR | typeof FAR, inner: Margin): void {
    const cellMetres = columnsPerCell * COLUMN_METRES;
    const tilesAlong = (metres: number): number => Math.round(metres / (cells * cellMetres));
    const [columns, rows] = [tilesAlong(WORLD_METRES.x + beyond.x * 2), tilesAlong(WORLD_METRES.z + beyond.z * 2)];
    const isLeftOut = (x: number, z: number): boolean =>
      x > -inner.x && x < WORLD_METRES.x + inner.x && z > -inner.z && z < WORLD_METRES.z + inner.z;
    for (let index = 0; index < columns * rows; index += 1) {
      const [column, row] = [index % columns, Math.floor(index / columns)];
      const first = [
        Math.round(-beyond.x / cellMetres) + column * cells,
        Math.round(-beyond.z / cellMetres) + row * cells,
      ] as const;
      this.#add(landMesh(world, { first, cells, columnsPerCell }, isLeftOut));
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
  const { x: width, z: depth } = WORLD_METRES;
  const wall = (a: readonly [number, number], b: readonly [number, number], top: number) =>
    [
      [a[0], top, a[1]],
      [a[0], top - RIM_DEPTH, a[1]],
      [b[0], top - RIM_DEPTH, b[1]],
      [b[0], top, b[1]],
    ] as const;
  for (let block = 0; block < WORLD_BLOCKS.x; block += 1) {
    const [from, to] = [block * BLOCK_METRES, (block + 1) * BLOCK_METRES];
    const north = world.topAt(block, 0) * BLOCK_METRES;
    const south = world.topAt(block, WORLD_BLOCKS.z - 1) * BLOCK_METRES;
    addFace(mesh, wall([to, 0], [from, 0], north), [0, 0, -1], RIM_COLOR);
    addFace(mesh, wall([from, depth], [to, depth], south), [0, 0, 1], RIM_COLOR);
  }
  for (let block = 0; block < WORLD_BLOCKS.z; block += 1) {
    const [from, to] = [block * BLOCK_METRES, (block + 1) * BLOCK_METRES];
    const west = world.topAt(0, block) * BLOCK_METRES;
    const east = world.topAt(WORLD_BLOCKS.x - 1, block) * BLOCK_METRES;
    addFace(mesh, wall([0, from], [0, to], west), [-1, 0, 0], RIM_COLOR);
    addFace(mesh, wall([width, to], [width, from], east), [1, 0, 0], RIM_COLOR);
  }
  return mesh;
}
