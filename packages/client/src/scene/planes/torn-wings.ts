import { STUB_METRES } from "@rookmarch/shared/vehicles/plane-faults";
import { type BufferGeometry, Color, Float32BufferAttribute } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { modelGeometry, type Solid } from "../solid/box-model.ts";
import { PLANE_VOXEL_METRES } from "./plane-parts.ts";

/** -1 is the left wing, 1 the right one. */
export type Side = -1 | 1;

const STUB = STUB_METRES / PLANE_VOXEL_METRES;
/** What is seen where a wing has come off. */
const TORN = new Color("#1d1b19").toArray();

/** What each corner has three numbers of, in this order. */
const CHANNELS = ["position", "normal", "color"] as const;
type Corner = readonly number[];

/** The same model with nothing left of these wings but a stub. */
export function tornGeometry(solids: readonly Solid[], sides: readonly Side[]): BufferGeometry {
  const pieces = solids.flatMap((solid) => {
    const geometry = modelGeometry([solid]).toNonIndexed();
    const corners = sides.reduce(cutOff, cornersIn(geometry));
    if (corners.length === 0) {
      return [];
    }
    for (const [place, name] of CHANNELS.entries()) {
      const values = corners.flatMap((corner) => corner.slice(place * 3, place * 3 + 3));
      geometry.setAttribute(name, new Float32BufferAttribute(values, 3));
    }
    return [geometry];
  });
  return mergeGeometries(pieces);
}

function cornersIn(geometry: BufferGeometry): Corner[] {
  const channels = CHANNELS.map((name) => geometry.getAttribute(name));
  return Array.from({ length: geometry.getAttribute("position").count }, (_, index) => {
    return channels.flatMap((channel) => [channel.getX(index), channel.getY(index), channel.getZ(index)]);
  });
}

/** Cuts all triangles where the stub ends, and closes the hole. */
function cutOff(corners: readonly Corner[], side: Side): Corner[] {
  const left: Corner[] = [];
  const edge: Corner[] = [];
  for (let first = 0; first < corners.length; first += 3) {
    const { kept, met } = cutTriangle(corners.slice(first, first + 3), side);
    edge.push(...met);
    left.push(...fanOf(kept));
  }
  return [...left, ...lidOn(edge, side)];
}

function cutTriangle(corners: readonly Corner[], side: Side): { kept: Corner[]; met: Corner[] } {
  const kept: Corner[] = [];
  const met: Corner[] = [];
  for (const [index, corner] of corners.entries()) {
    const next = corners[(index + 1) % corners.length] ?? corner;
    const [here, there] = [roomFor(corner, side), roomFor(next, side)];
    if (here >= 0) {
      kept.push(corner);
    }
    if (here * there < 0) {
      const share = here / (here - there);
      const crossing = corner.map((value, place) => value + ((next[place] ?? value) - value) * share);
      kept.push(crossing);
      met.push(crossing);
    }
  }
  return { kept, met };
}

/** How far a corner lies before the end of the stub. */
function roomFor([x = 0]: Corner, side: Side): number {
  return STUB - x * side;
}

function fanOf(corners: readonly Corner[]): Corner[] {
  const [first, ...others] = corners;
  return others.slice(1).flatMap((third, index) => {
    const second = others[index];
    return first === undefined || second === undefined ? [] : [first, second, third];
  });
}

/** Closes the hole that the edge runs around, to be seen from outside. */
function lidOn(edge: readonly Corner[], side: Side): Corner[] {
  if (edge.length < 3) {
    return [];
  }
  const middleOf = (place: number): number => edge.reduce((sum, corner) => sum + (corner[place] ?? 0), 0) / edge.length;
  const [y, z] = [middleOf(1), middleOf(2)];
  const angleOf = ([, up = 0, along = 0]: Corner): number => Math.atan2(along - z, up - y) * side;
  const around = edge.toSorted((one, other) => angleOf(one) - angleOf(other));
  return fanOf(around.map((corner) => [...corner.slice(0, 3), side, 0, 0, ...TORN]));
}
