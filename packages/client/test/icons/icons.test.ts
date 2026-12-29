import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { describe, expect, it } from "vitest";

import { vehiclePicture } from "#/hud/vehicle-pictures.ts";
import { EVERY_VEHICLE, vehicleOutline } from "#/icons/vehicle-outlines.ts";
import { MEANS_OUTLINES, vehicleArmedWith, weaponOutline } from "#/icons/weapon-outlines.ts";

/** Whether no two of these look the same. */
function areDistinct(signs: readonly unknown[]): boolean {
  return new Set(signs.map((sign) => JSON.stringify(sign))).size === signs.length;
}

describe("the icons", () => {
  it("are different for every vehicle, each of which has a picture too", () => {
    expect(EVERY_VEHICLE).toHaveLength(21);
    expect(areDistinct(EVERY_VEHICLE.map(vehicleOutline))).toBe(true);
    expect(areDistinct(EVERY_VEHICLE.map(vehiclePicture))).toBe(true);
  });

  it("are different for every way to die", () => {
    expect(areDistinct(Object.values(MEANS_OUTLINES))).toBe(true);
  });

  it("exist for every weapon, and are those of the vehicle for what is built into one", () => {
    for (const weapon of Object.values(Weapon)) {
      const vehicle = vehicleArmedWith(weapon);
      const outline = weaponOutline(weapon);
      expect(JSON.stringify(outline).length).toBeGreaterThan(30);
      expect(vehicle === null || JSON.stringify(vehicleOutline(vehicle)) === JSON.stringify(outline)).toBe(true);
    }
  });
});
