import { Weapon } from "@rookmarch/shared/combat/arsenal";
import type { VehicleSite } from "@rookmarch/shared/maps/game-map";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { Team } from "@rookmarch/shared/team";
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
const by = { shooterId: 3, weapon: Weapon.flak };

describe("an aircraft", () => {
  it("comes with its pilot in the air, and is replaced a while after its end", () => {
    const plane = new Plane(0, site);
    expect(plane).toMatchObject({ isReady: true, isThere: false });
    plane.launch(7);
    expect(plane.pose).toMatchObject({ team: Team.allies, make: Team.allies, pilotId: 7, health });
    expect(plane.suffer(health, by)).toMatchObject({ isShotDown: true });
    expect(plane.lastHit).toMatchObject(by);
    plane.end();
    for (let tick = 0; tick < replacementTicks - 1; tick += 1) {
      plane.age();
    }
    expect(plane.isReady).toBe(false);
    plane.age();
    expect(plane.isReady).toBe(true);
  });

  it("gives its pilot time to get out, unless a single heavy hit ends it", () => {
    const plane = new Plane(0, site);
    plane.launch(7);
    expect(plane.suffer(health - 20, by)).toEqual({ isShotDown: false, isTornApart: false });
    expect(plane.state.isLost).toBe(false);
    expect(plane.suffer(60, by)).toEqual({ isShotDown: true, isTornApart: false });
    expect(plane.state.isLost).toBe(true);
    plane.launch(7);
    expect(plane.state.isLost).toBe(false);
    expect(plane.suffer(health, by)).toEqual({ isShotDown: true, isTornApart: true });
  });

  it("remembers who shot it down for as long as it falls, but soon forgets a mere hit", () => {
    const plane = new Plane(0, site);
    const wait = () => {
      for (let tick = 0; tick < TICKS_PER_SECOND * 20; tick += 1) {
        plane.age();
      }
    };
    plane.launch(7);
    plane.suffer(20, by);
    wait();
    expect(plane.lastHit).toBeNull();
    plane.suffer(health, by);
    wait();
    expect(plane.lastHit).toMatchObject(by);
  });
});
