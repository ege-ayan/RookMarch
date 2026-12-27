import type { VehicleSite } from "@rookmarch/shared/maps/game-map";
import { Team } from "@rookmarch/shared/team";
import { PLANE_TRAITS, PlaneKind } from "@rookmarch/shared/vehicles/plane-kinds";
import { describe, expect, it } from "vitest";

import { Plane, REPLACEMENT_TICKS } from "#/match/plane.ts";

const site: VehicleSite<PlaneKind> = {
  kind: PlaneKind.interceptor,
  make: Team.allies,
  team: null,
  place: [20, 14, 20],
  yaw: 0,
};

describe("an aircraft that is nobody's", () => {
  it("belongs to the team of whoever takes off in it, until it is replaced", () => {
    const plane = new Plane(0, site);
    expect(plane.team).toBeNull();
    plane.launch({ id: 7, team: Team.axis });
    expect(plane.pose).toMatchObject({ team: Team.axis, make: Team.allies, pilotId: 7, isParked: false });
    plane.suffer(PLANE_TRAITS[site.kind].health, 3);
    plane.end();
    for (let tick = 0; tick < REPLACEMENT_TICKS; tick += 1) {
      plane.age();
    }
    expect(plane.pose).toMatchObject({ team: null, isParked: true });
  });
});
