import { BEARINGS, type Bearing } from "@rookmarch/shared/last-stand/bearing";

import type { Random } from "../bots/aim.ts";

/** Two sides of a push lie at least so many steps of the compass apart. */
export const APART = 2;

/** So many sides that lie apart from each other, in order, and none that was used last if that is possible. */
export function drawSides(count: number, last: readonly Bearing[], random: Random): readonly Bearing[] {
  const lucks = BEARINGS.map((bearing) => random() + (last.includes(bearing) ? BEARINGS.length : 0));
  const luckOf = (sides: readonly Bearing[]): number =>
    sides.reduce<number>((sum, side) => sum + (lucks[side] ?? 0), 0);
  // Picking one after the other could leave no room for the last.
  const [first = []] = setsOf(count).toSorted((one, other) => luckOf(one) - luckOf(other));
  return first;
}

function setsOf(count: number): readonly (readonly Bearing[])[] {
  const sets: (readonly Bearing[])[] = [[]];
  for (const bearing of BEARINGS) {
    const roomy = sets.filter((set) => set.every((other) => stepsBetween(bearing, other) >= APART));
    sets.push(...roomy.map((set) => [...set, bearing]));
  }
  return sets.filter(({ length }) => length === count);
}

function stepsBetween(one: Bearing, other: Bearing): number {
  const steps = Math.abs(one - other);
  return Math.min(steps, BEARINGS.length - steps);
}
