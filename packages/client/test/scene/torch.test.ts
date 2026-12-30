import { HAND_WEAPONS } from "@rookmarch/shared/combat/arsenal";
import { describe, expect, it } from "vitest";

import { torchSpot } from "#/scene/weapons/torch.ts";
import { Carriage, carriageOf, tipOf } from "#/scene/weapons/weapon-models.ts";

describe("the torch on a weapon", () => {
  it.each(HAND_WEAPONS)("hangs under the muzzle of weapon %i, but not from a blade", (weapon) => {
    const spot = torchSpot(weapon);
    if (carriageOf(weapon) === Carriage.blade) {
      expect(spot).toBeNull();
      return;
    }
    const [x, y, z] = tipOf(weapon);
    expect(spot?.[0]).toBe(x);
    expect(spot?.[1]).toBeLessThan(y - 1);
    expect(spot?.[1]).toBeGreaterThan(y - 7);
    // The flash of a shot is in front of it.
    expect(spot?.[2]).toBeGreaterThan(z);
  });
});
