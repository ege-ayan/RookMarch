import { Weapon } from "@rookmarch/shared/combat/arsenal";
import type { VehicleSite } from "@rookmarch/shared/maps/game-map";
import { Team } from "@rookmarch/shared/team";
import { launchedPlane } from "@rookmarch/shared/vehicles/plane";
import { PlaneKind } from "@rookmarch/shared/vehicles/plane-kinds";
import { planeTraits } from "@rookmarch/shared/vehicles/plane-traits";
import { describe, expect, it } from "vitest";

import { Plane } from "#/match/plane.ts";

const site: VehicleSite<PlaneKind> = {
  kind: PlaneKind.interceptor,
  make: Team.allies,
  place: [20, 14, 20],
  yaw: 0,
};
const { health, replacementTicks } = planeTraits(site);

describe("an aircraft", () => {
  it("comes with its pilot in the air, and is replaced a while after its end", () => {
    const plane = new Plane(0, site);
    expect(plane).toMatchObject({ isReady: true, isThere: false });
    plane.launch(7);
    expect(plane.pose).toMatchObject({ team: Team.allies, make: Team.allies, pilotId: 7, health });
    expect(plane.suffer(health, { shooterId: 3, weapon: Weapon.flak })).toBe(true);
    expect(plane.lastHit).toMatchObject({ shooterId: 3, weapon: Weapon.flak });
    plane.end();
    for (let tick = 0; tick < replacementTicks - 1; tick += 1) {
      plane.age();
    }
    expect(plane.isReady).toBe(false);
    plane.age();
    expect(plane.isReady).toBe(true);
  });
  it("is mended over its airfield, and tells of whole points only", () => {
    const plane = new Plane(0, site);
    plane.launch(7);
    plane.become({ ...launchedPlane(site.place, site.yaw, site), place: [20, 40, 20] });
    plane.suffer(health / 2, { shooterId: 3, weapon: Weapon.flak });
    const before = plane.pose.health;
    const told = Array.from({ length: 200 }, () => {
      plane.serve(true);
      return plane.pose.health;
    });
    expect(told.every((points) => Number.isInteger(points))).toBe(true);
    expect(told.at(-1)).toBeGreaterThan(before);
  });
});
