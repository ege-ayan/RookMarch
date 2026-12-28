import type { ModelBox } from "../solid/box-model.ts";

const CANOPY = { light: "#d9d3bd", dark: "#bdb69c", line: "#8f8a78" } as const;

/** Measured from between the shoulders. */
export const PARACHUTE: readonly ModelBox[] = [
  { from: [-34, 66, -34], to: [34, 72, 34], color: CANOPY.dark },
  { from: [-42, 58, -24], to: [42, 66, 24], color: CANOPY.light },
  { from: [-24, 58, -42], to: [24, 66, 42], color: CANOPY.light },
  { from: [-24, 72, -24], to: [24, 77, 24], color: CANOPY.light },
  { from: [-10, 77, -10], to: [10, 79, 10], color: CANOPY.dark },
  ...[-1, 1].flatMap((side): ModelBox[] => [
    { from: [side * 3 - 0.4, 0, -0.4], to: [side * 3 + 0.4, 58, 0.4], color: CANOPY.line },
    { from: [side * 24 - 0.4, 40, -0.4], to: [side * 24 + 0.4, 58, 0.4], color: CANOPY.line },
    { from: [-0.4, 40, side * 24 - 0.4], to: [0.4, 58, side * 24 + 0.4], color: CANOPY.line },
    { from: [Math.min(0, side * 24), 39.6, -0.4], to: [Math.max(0, side * 24), 40.4, 0.4], color: CANOPY.line },
    { from: [-0.4, 39.6, Math.min(0, side * 24)], to: [0.4, 40.4, Math.max(0, side * 24)], color: CANOPY.line },
  ]),
];
