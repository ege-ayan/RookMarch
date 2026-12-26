import type { ModelBox } from "./box-model.ts";

const BOTH_SIDES = [-1, 1] as const;

/** A box on each side of a vehicle, given for the right one. */
export function mirrored({ from, to, color }: ModelBox): ModelBox[] {
  return BOTH_SIDES.map((side) => {
    const [one, other] = [from[0] * side, to[0] * side];
    return {
      from: [Math.min(one, other), from[1], from[2]],
      to: [Math.max(one, other), to[1], to[2]],
      color,
    };
  });
}
