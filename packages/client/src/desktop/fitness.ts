/** Below this the lobby and the lists of vehicles no longer fit. Most small laptops are above it. */
export const LEAST_WINDOW = { width: 1100, height: 560 } as const;

export type Device = { width: number; height: number; hasMouse: boolean; canHoldMouse: boolean };

/** Whether the game can be played on it: with a mouse that it can keep to itself, and in a window with enough room. */
export function isFit({ width, height, hasMouse, canHoldMouse }: Device): boolean {
  return hasMouse && canHoldMouse && width >= LEAST_WINDOW.width && height >= LEAST_WINDOW.height;
}
