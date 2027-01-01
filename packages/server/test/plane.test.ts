import { Weapon } from "@rookmarch/shared/combat/arsenal";
import type { VehicleSite } from "@rookmarch/shared/maps/game-map";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { Team } from "@rookmarch/shared/team";
import { ALL_SOUND, PlanePart } from "@rookmarch/shared/vehicles/plane-faults";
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
const toBody = (damage: number) => ({ damage, part: PlanePart.body });
const by = { shooterId: 3, weapon: Weapon.flak };

describe("an aircraft", () => {
  it("comes with its pilot in the air, and is replaced a while after its end", () => {
    const plane = new Plane(0, site);
    expect(plane).toMatchObject({ isReady: true, isThere: false });
    plane.launch(7);
    expect(plane.pose).toMatchObject({ team: Team.allies, make: Team.allies, pilotId: 7, health });
    expect(plane.suffer(toBody(health), by)).toMatchObject({ isShotDown: true });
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
    expect(plane.suffer(toBody(health - 20), by)).toEqual({ isShotDown: false, isTornApart: false });
    expect(plane.state.isLost).toBe(false);
    expect(plane.suffer(toBody(60), by)).toEqual({ isShotDown: true, isTornApart: false });
    expect(plane.state.isLost).toBe(true);
    plane.launch(7);
    expect(plane.state.isLost).toBe(false);
    expect(plane.suffer(toBody(health), by)).toEqual({ isShotDown: true, isTornApart: true });
  });

  it("remembers who shot it down for as long as it falls, but soon forgets a mere hit", () => {
    const plane = new Plane(0, site);
    const wait = () => {
      for (let tick = 0; tick < TICKS_PER_SECOND * 20; tick += 1) {
        plane.age();
      }
    };
    plane.launch(7);
    plane.suffer(toBody(20), by);
    wait();
    expect(plane.lastHit).toBeNull();
    plane.suffer(toBody(health), by);
    wait();
    expect(plane.lastHit).toMatchObject(by);
  });

  it("has parts that break one by one, and does not fly without both wings", () => {
    const plane = new Plane(0, site);
    plane.launch(7);
    const wing = { damage: health * 0.2, part: PlanePart.leftWing };
    plane.suffer(wing, by);
    plane.suffer({ damage: health * 0.2, part: PlanePart.tail }, by);
    expect(plane.state.faults).toEqual(ALL_SOUND);
    expect(plane.suffer(wing, by).isShotDown).toBe(false);
    expect(plane.state.faults).toEqual({ ...ALL_SOUND, [PlanePart.leftWing]: true });
    expect(plane.suffer({ damage: health * 0.36, part: PlanePart.rightWing }, by).isShotDown).toBe(true);
    plane.launch(7);
    expect(plane.state.faults).toEqual(ALL_SOUND);
    expect(plane.suffer(wing, by).isShotDown).toBe(false);
    expect(plane.state.faults).toEqual(ALL_SOUND);
  });

  it("remembers who broke a part of it for as long as it stays up", () => {
    const plane = new Plane(0, site);
    plane.launch(7);
    plane.suffer({ damage: health * 0.3, part: PlanePart.engine }, by);
    for (let tick = 0; tick < TICKS_PER_SECOND * 20; tick += 1) {
      plane.age();
    }
    expect(plane.lastHit).toMatchObject(by);
  });
});
