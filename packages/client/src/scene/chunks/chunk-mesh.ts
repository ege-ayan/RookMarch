import { CHUNK_BLOCKS } from "@rookmarch/shared/world/dimensions";
import { Material } from "@rookmarch/shared/world/material";

import { VOLUME_ORIGIN, VOLUME_STRIDES } from "./chunk-volume.ts";

/** The visible faces of a chunk, merged into as few rectangles as shading allows. */
export type ChunkMesh = {
  /** Four bytes per vertex: x, y and z in blocks from the chunk's corner, then the face's direction. */
  corners: Uint8Array<ArrayBuffer>;
  /**
   * Four bytes per vertex: material, light from 0 (in a corner) to 3 (open), then which end of its
   * rectangle it is at along each side, 0 or 1.
   */
  surfaces: Uint8Array<ArrayBuffer>;
  /** Triangles, counter-clockwise seen from outside. */
  indices: Uint32Array<ArrayBuffer>;
};

type Axis = 0 | 1 | 2;

/** One of the six ways a face can look. `across` x `along` points along +`axis`. */
type Direction = { id: number; axis: Axis; across: Axis; along: Axis; sign: 1 | -1 };

/** Numbered +x, -x, +y, -y, +z, -z, as the shader expects. */
const DIRECTIONS: readonly Direction[] = [
  { id: 0, axis: 0, across: 1, along: 2, sign: 1 },
  { id: 1, axis: 0, across: 1, along: 2, sign: -1 },
  { id: 2, axis: 1, across: 2, along: 0, sign: 1 },
  { id: 3, axis: 1, across: 2, along: 0, sign: -1 },
  { id: 4, axis: 2, across: 0, along: 1, sign: 1 },
  { id: 5, axis: 2, across: 0, along: 1, sign: -1 },
];

const OPEN = 3;

/** Light at the corners of a face: low or high in `across`, then low or high in `along`. */
type CornerLight = readonly [lowLow: number, highLow: number, lowHigh: number, highHigh: number];

/** A rectangle of equal faces within one slice of the chunk. */
type Patch = { slice: number; across: number; along: number; width: number; length: number; face: number };

export function buildChunkMesh(volume: Uint8Array): ChunkMesh {
  const target = { corners: [] as number[], surfaces: [] as number[], indices: [] as number[] };
  const faces = new Int32Array(CHUNK_BLOCKS * CHUNK_BLOCKS);
  for (const direction of DIRECTIONS) {
    for (let slice = 0; slice < CHUNK_BLOCKS; slice += 1) {
      if (findFaces(volume, direction, slice, faces)) {
        for (const patch of mergeFaces(faces, slice)) {
          addPatch(target, direction, patch);
        }
      }
    }
  }
  return {
    corners: Uint8Array.from(target.corners),
    surfaces: Uint8Array.from(target.surfaces),
    indices: Uint32Array.from(target.indices),
  };
}

/** Writes each face of a slice as one number, 0 where there is none. False when there are none at all. */
function findFaces(volume: Uint8Array, { axis, across, along, sign }: Direction, slice: number, faces: Int32Array) {
  const strideAcross = VOLUME_STRIDES[across];
  const strideAlong = VOLUME_STRIDES[along];
  const outward = VOLUME_STRIDES[axis] * sign;
  const start = VOLUME_ORIGIN + slice * VOLUME_STRIDES[axis];
  let isAny = false;
  for (let row = 0; row < CHUNK_BLOCKS; row += 1) {
    for (let column = 0; column < CHUNK_BLOCKS; column += 1) {
      const block = start + column * strideAcross + row * strideAlong;
      const material = volume[block] ?? Material.air;
      const isVisible = material !== Material.air && volume[block + outward] === Material.air;
      const face = isVisible ? packFace(material, lightAround(volume, block + outward, strideAcross, strideAlong)) : 0;
      faces[column + row * CHUNK_BLOCKS] = face;
      isAny ||= isVisible;
    }
  }
  return isAny;
}

/** Light at the corners of a face, from the blocks around the open one in front of it. */
function lightAround(volume: Uint8Array, front: number, across: number, along: number): CornerLight {
  const lightAt = (acrossStep: number, alongStep: number): number => {
    const isAcross = Number(volume[front + acrossStep] !== Material.air);
    const isAlong = Number(volume[front + alongStep] !== Material.air);
    if (isAcross + isAlong === 2) {
      return 0;
    }
    return OPEN - isAcross - isAlong - Number(volume[front + acrossStep + alongStep] !== Material.air);
  };
  return [lightAt(-across, -along), lightAt(across, -along), lightAt(-across, along), lightAt(across, along)];
}

/** The material in the low byte, then two bits for each corner's light. */
function packFace(material: number, light: CornerLight): number {
  return material | (light[0] << 8) | (light[1] << 10) | (light[2] << 12) | (light[3] << 14);
}

function lightOf(face: number): CornerLight {
  return [(face >> 8) & 3, (face >> 10) & 3, (face >> 12) & 3, (face >> 14) & 3];
}

/** Empties `faces` into rectangles. */
function* mergeFaces(faces: Int32Array, slice: number): Generator<Patch> {
  for (let cell = 0; cell < faces.length; cell += 1) {
    const face = faces[cell] ?? 0;
    if (face !== 0) {
      const across = cell % CHUNK_BLOCKS;
      const along = Math.floor(cell / CHUNK_BLOCKS);
      const width = widthOf(faces, cell, face, CHUNK_BLOCKS - across);
      const length = lengthOf(faces, cell, face, width, CHUNK_BLOCKS - along);
      for (let row = 0; row < length; row += 1) {
        faces.fill(0, cell + row * CHUNK_BLOCKS, cell + row * CHUNK_BLOCKS + width);
      }
      yield { slice, across, along, width, length, face };
    }
  }
}

/** Light that changes across a face would stretch if faces were merged that way, so those stay apart. */
function widthOf(faces: Int32Array, cell: number, face: number, room: number): number {
  const [lowLow, highLow, lowHigh, highHigh] = lightOf(face);
  if (lowLow !== highLow || lowHigh !== highHigh) {
    return 1;
  }
  let width = 1;
  while (width < room && faces[cell + width] === face) {
    width += 1;
  }
  return width;
}

function lengthOf(faces: Int32Array, cell: number, face: number, width: number, room: number): number {
  const [lowLow, highLow, lowHigh, highHigh] = lightOf(face);
  if (lowLow !== lowHigh || highLow !== highHigh) {
    return 1;
  }
  let length = 1;
  while (length < room && isRowOf(faces, cell + length * CHUNK_BLOCKS, face, width)) {
    length += 1;
  }
  return length;
}

function isRowOf(faces: Int32Array, start: number, face: number, width: number): boolean {
  for (let cell = start; cell < start + width; cell += 1) {
    if (faces[cell] !== face) {
      return false;
    }
  }
  return true;
}

type MeshTarget = { corners: number[]; surfaces: number[]; indices: number[] };

function addPatch(target: MeshTarget, direction: Direction, patch: Patch): void {
  const first = target.corners.length / 4;
  const light = lightOf(patch.face);
  const material = patch.face & 0xff;
  for (const [corner, value] of light.entries()) {
    const corners: [number, number, number, number] = [0, 0, 0, direction.id];
    corners[direction.axis] = patch.slice + (direction.sign > 0 ? 1 : 0);
    corners[direction.across] = patch.across + (corner & 1) * patch.width;
    corners[direction.along] = patch.along + (corner >> 1) * patch.length;
    target.corners.push(...corners);
    target.surfaces.push(material, value, corner & 1, corner >> 1);
  }
  for (const corner of trianglesOf(light, direction.sign)) {
    target.indices.push(first + corner);
  }
}

/** Splits a face along its brighter diagonal, so that a dark corner darkens one triangle and not two. */
function trianglesOf([lowLow, highLow, lowHigh, highHigh]: CornerLight, sign: 1 | -1): readonly number[] {
  const triangles = lowLow + highHigh >= highLow + lowHigh ? [0, 1, 3, 0, 3, 2] : [0, 1, 2, 1, 3, 2];
  return sign > 0 ? triangles : triangles.reverse();
}
