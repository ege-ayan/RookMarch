import { COLUMN_METRES, isOverGround, type LandColumn, landColumn } from "@rookmarch/shared/maps/landscape";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { Color } from "three";

/** A square piece of the land. Cells are counted from the corner of the world of blocks. */
export type LandTile = {
  /** Its first cell, eastwards and southwards. */
  first: readonly [column: number, row: number];
  /** Cells along each side. */
  cells: number;
  /** How many columns wide a cell is. Far away, one stands for several. */
  columnsPerCell: number;
};

export type LandMesh = { positions: number[]; normals: number[]; colors: number[]; indices: number[] };

type Corner = readonly [x: number, y: number, z: number];

/** The sides of a cell: where the next one is, and the way that the face between them looks. */
const SIDES = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

/** Beside the world of blocks a face reaches this much further down, in metres, as the ground there is uneven. */
const SKIRT_METRES = 3;

const GRASS = "#6a743e";
/** Meadows, corn, stubble and ploughed soil. */
const FIELDS = [GRASS, "#727c44", "#9a8a4c", "#8d8450", "#7a6444", "#667040"] as const;
const LEAVES = ["#46582c", "#3f5128", "#4d6031"] as const;

/** Fields are so large, in metres, and lie in rows that are shifted against each other. */
const FIELD = { length: 76, width: 44, shift: 31 } as const;
/** This close to the world of blocks there is only grass, as within, in metres. */
const COMMON_METRES = 14;

/** The land in one tile, but for cells that `isLeftOut`. */
export function landMesh(world: VoxelWorld, tile: LandTile, isLeftOut: (x: number, z: number) => boolean): LandMesh {
  const mesh: LandMesh = { positions: [], normals: [], colors: [], indices: [] };
  const size = tile.columnsPerCell * COLUMN_METRES;
  for (let index = 0; index < tile.cells ** 2; index += 1) {
    const column = tile.first[0] + (index % tile.cells);
    const row = tile.first[1] + Math.floor(index / tile.cells);
    const [x, z] = [column * size, row * size];
    if (!isLeftOut(x + size / 2, z + size / 2)) {
      addCell(world, mesh, tile.columnsPerCell, column, row);
    }
  }
  return mesh;
}

function addCell(world: VoxelWorld, mesh: LandMesh, columnsPerCell: number, column: number, row: number): void {
  const size = columnsPerCell * COLUMN_METRES;
  const [x, z] = [column * size, row * size];
  const { top, isWood } = cellAt(world, columnsPerCell, column, row);
  const color = isWood ? pick(LEAVES, column, row) : fieldColor(x, z);
  const corners: Corner[] = [
    [x, top, z],
    [x, top, z + size],
    [x + size, top, z + size],
    [x + size, top, z],
  ];
  addFace(mesh, corners, [0, 1, 0], color);
  for (const [east, south] of SIDES) {
    const isBesideBlocks = isOverGround([x + size / 2 + east * size, 0, z + size / 2 + south * size]);
    const bottom = isBesideBlocks ? top - SKIRT_METRES : cellAt(world, columnsPerCell, column + east, row + south).top;
    if (bottom < top) {
      addFace(mesh, sideOf([x, z], size, [east, south], [bottom, top]), [east, 0, south], color);
    }
  }
}

function cellAt(world: VoxelWorld, columnsPerCell: number, column: number, row: number): LandColumn {
  const middle = Math.floor(columnsPerCell / 2);
  return landColumn(world, column * columnsPerCell + middle, row * columnsPerCell + middle);
}

/** The corners of an upright face, the way round that it is seen from outside. */
function sideOf(
  [x, z]: readonly [number, number],
  size: number,
  [east, south]: readonly [number, number],
  [bottom, top]: readonly [number, number],
): Corner[] {
  const [middleX, middleZ] = [x + ((1 + east) * size) / 2, z + ((1 + south) * size) / 2];
  const half = size / 2;
  const at = (side: number, y: number): Corner => [middleX + south * side * half, y, middleZ - east * side * half];
  return [at(-1, top), at(-1, bottom), at(1, bottom), at(1, top)];
}

export function addFace(mesh: LandMesh, corners: readonly Corner[], normal: Corner, color: string): void {
  const first = mesh.positions.length / 3;
  const channels = new Color(color).toArray();
  for (const corner of corners) {
    mesh.positions.push(...corner);
    mesh.normals.push(...normal);
    mesh.colors.push(...channels);
  }
  mesh.indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
}

function fieldColor(x: number, z: number): string {
  const margin = COMMON_METRES;
  if ([-margin, margin].some((east) => [-margin, margin].some((south) => isOverGround([x + east, 0, z + south])))) {
    return GRASS;
  }
  const strip = Math.floor(z / FIELD.width);
  return pick(FIELDS, Math.floor((x + strip * FIELD.shift) / FIELD.length), strip);
}

/** Always the same one for the same place. */
function pick(colors: readonly string[], one: number, other: number): string {
  let bits = Math.imul(one, 0x27_d4_eb_2f) ^ Math.imul(other, 0x16_56_67_b1);
  bits = Math.imul(bits ^ (bits >>> 15), 0x85_eb_ca_6b);
  return colors[((bits ^ (bits >>> 13)) >>> 0) % colors.length] ?? GRASS;
}
