import { describe, expect, it } from "vitest";

import { type Device, isFit, LEAST_WINDOW } from "#/desktop/fitness.ts";

const desktop: Device = { ...LEAST_WINDOW, hasMouse: true, canHoldMouse: true };

describe("what the game can be played on", () => {
  it("is a desktop whose window is just large enough", () => {
    expect(isFit(desktop)).toBe(true);
  });

  it.each<[string, Partial<Device>]>([
    ["a window that is too narrow", { width: LEAST_WINDOW.width - 1 }],
    ["a window that is too low", { height: LEAST_WINDOW.height - 1 }],
    ["a tablet, however large", { width: 1366, height: 1024, hasMouse: false }],
    ["a phone with a pen", { canHoldMouse: false }],
  ])("is not %s", (_, difference) => {
    expect(isFit({ ...desktop, ...difference })).toBe(false);
  });
});
