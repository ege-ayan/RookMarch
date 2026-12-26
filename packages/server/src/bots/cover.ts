import type { Position } from "@rookmarch/shared/movement/collision";
import { STANDING } from "@rookmarch/shared/movement/player";
import { firstBlock } from "@rookmarch/shared/world/raycast";

import type { Scene } from "./scene.ts";
import { cellOf, type WalkGrid } from "./walk-grid.ts";

/** Cells looked at. The nearest come first, so this is a circle of some seven metres on open ground. */
const MOST_CELLS = 140;
/** Everyone looks for the head of whoever hides, a little below its top. */
const HEAD_METRES = STANDING.height - 0.25;

/**
 * The nearest place that can be walked to where someone who sees from `threat` cannot see a soldier
 * standing. Null when there is none close by.
 */
export function coverFrom(
  { world, grid }: Pick<Scene, "world" | "grid">,
  feet: Position,
  threat: Position,
): Position | null {
  for (const cell of cellsAround(grid, cellOf(feet))) {
    const [x, y, z] = grid.placeOf(cell);
    const isHidden = [HEAD_METRES, HEAD_METRES / 2].every(
      (height) => firstBlock(world, threat, [x, y + height, z]) !== null,
    );
    if (isHidden) {
      return [x, y, z];
    }
  }
  return null;
}

/** The cells that can be walked to from one, nearest first. */
function* cellsAround(grid: WalkGrid, start: number): Generator<number> {
  const seen = new Set([start]);
  let edge = [start];
  while (edge.length > 0 && seen.size < MOST_CELLS) {
    const next: number[] = [];
    for (const cell of edge) {
      yield cell;
      for (const beside of grid.waysFrom(cell)) {
        if (!(seen.has(beside) || grid.needsJump(cell, beside))) {
          seen.add(beside);
          next.push(beside);
        }
      }
    }
    edge = next;
  }
}
