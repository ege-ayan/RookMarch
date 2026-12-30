import type { Position } from "@rookmarch/shared/movement/collision";

import { bandOn } from "../solid/bands.ts";
import type { Solid } from "../solid/box-model.ts";
import type { Model } from "../solid/fleet.ts";
import type { Loft } from "../solid/loft.ts";
import { mirrored } from "../solid/mirrored.ts";
import { box, ribs, tiers, tube } from "../solid/shapes.ts";

export const PLANE_VOXEL_METRES = 0.1;

/**
 * Aircraft are only seen in the air, where their wheels are in and their propellers a blur. Whoever sits in one does not
 * see its canopy from outside.
 */
export type PlanePart = "airframe" | "canopy";

/** Where the middle of a propeller is, in voxels, and how long its blades are. */
export type Propeller = { at: readonly [x: number, y: number, z: number]; reach: number };

export type PlaneModel = Model<PlanePart> & {
  propellers: readonly Propeller[];
  /** Where its guns end, in voxels from its middle. They are seen to fire in turns. */
  muzzles: readonly Position[];
};

export const BLACK = "#1f1f1e";
export const WHITE = "#e2dfd0";
export const GLASS = "#8fb0b5";
export const FRAME = "#3a3d36";
export const RUBBER = "#1f1f1f";
export const STEEL = "#5a5e60";
export const YELLOW = "#d8b23c";

type Span = readonly [from: number, to: number];

/** The cone in front of a propeller, whose plane is at `z`. */
export function spinner(z: number, radius: number, color: string, tip: string = color, x = 0): Solid[] {
  return [
    tube([x, 0], [z - 3.4, z + 0.6], [radius * 0.72, radius], color),
    tube([x, 0], [z - 6.4, z - 3.4], [0.5, radius * 0.72], tip),
  ];
}

/** The front of a round engine, open around the hub of its propeller. */
export function cowling(z: Span, radius: number, color: string): Solid[] {
  const [front, back] = z;
  return [
    tube([0, 0], [front, front + 2.6], [radius * 0.86, radius], color),
    tube([0, 0], [front + 2.6, back], radius, color),
    tube([0, 0], [front - 0.15, front + 0.2], radius * 0.7, BLACK),
  ];
}

/** An upright tail fin, from its foot to its tip. */
export function fin(list: readonly { y: number; z: Span; x?: number }[], color: string, thick = 0.9): Loft {
  return tiers(
    list.map((tier) => ({ ...tier, half: thick / 2 })),
    color,
  );
}

/** Panes over the seats, with a frame at each of `frames`. */
export function canopyOf(list: Parameters<typeof ribs>[0], frames: readonly number[]): Solid[] {
  const glass = ribs(list, GLASS);
  return [glass, ...frames.map((z) => bandOn(glass, [z - 0.3, z + 0.3], FRAME))];
}

/** The pipes along both sides of an engine in line. */
export function exhausts([from, to]: Span, x: number, y: number): Solid[] {
  return mirrored(box([x - 0.6, y - 0.6, from], [x + 0.4, y + 0.6, to], BLACK));
}

/** The black and white bands that the Allies wore from June 1944 on, around a wing or a fuselage. */
export function invasionStripes(on: Loft, from: number, wide: number): Loft[] {
  return [WHITE, BLACK, WHITE, BLACK, WHITE].map((color, index) =>
    bandOn(on, [from + index * wide, from + (index + 1) * wide], color),
  );
}
