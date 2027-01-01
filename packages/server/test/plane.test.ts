import { Weapon } from "@rookmarch/shared/combat/arsenal";
import type { VehicleSite } from "@rookmarch/shared/maps/game-map";
import { buildStage, planeSites } from "@rookmarch/shared/maps/stage";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { Team } from "@rookmarch/shared/team";
import { VILLAGE } from "@rookmarch/shared/testing/village";
import { ALL_SOUND, type PlaneFault, PlanePart } from "@rookmarch/shared/vehicles/plane-faults";
import { PlaneKind } from "@rookmarch/shared/vehicles/plane-kinds";
import { planeTraits } from "@rookmarch/shared/vehicles/plane-traits";
import { VehicleKind } from "@rookmarch/shared/vehicles/seats";
import { describe, expect, it } from "vitest";

import { Hangar } from "#/match/hangar.ts";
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
    const other = { shooterId: 4, weapon: Weapon.garand };
    plane.suffer({ damage: 1, part: PlanePart.engine }, other);
    expect(plane.lastHit).toMatchObject(other);
    for (let tick = 0; tick < TICKS_PER_SECOND * 20; tick += 1) {
      plane.age();
    }
    expect(plane.lastHit).toMatchObject(by);
    plane.launch(7);
    expect(plane.lastHit).toBeNull();
  });
});

describe("two aircraft that touch", () => {
  /**
   * What is broken of both, and how many are lost or in pieces, when the second is there as measured from the first,
   * which flies north and comes without the torn wings.
   */
  function meeting([right, back]: readonly [number, number], yaw: number, torn: readonly PlaneFault[] = []) {
    const stage = buildStage(VILLAGE);
    const hangar = new Hangar(stage);
    const [one, other] = [Team.allies, Team.axis].map((team, id) => {
      const { kind } = planeSites(stage).find(({ make }) => make === team) ?? site;
      const berth = hangar.deploy({ type: VehicleKind.plane, kind }, { id, team });
      return hangar.planeOf(berth?.planeId ?? -1);
    });
    if (one === undefined || other === undefined) {
      throw new Error("There are no aircraft.");
    }
    one.become({ ...one.state, place: [200, 90, 200], yaw: 0 });
    other.become({ ...other.state, place: [200 + right, 90, 200 + back], yaw });
    for (const wing of torn) {
      one.tearOff(wing);
    }
    const { downed, crashed } = hangar.step(() => true, []);
    return { lost: crashed.length, downed: downed.length, one: one.state, other: other.state };
  }

  const sideBySide = (metres: number, torn: readonly PlaneFault[] = []) => meeting([metres, 0], 0, torn);

  it("lose only the wings between them, and fly on", () => {
    const { lost, one, other } = sideBySide(6);
    expect(lost).toBe(0);
    expect(one).toMatchObject({ isLost: false, faults: { ...ALL_SOUND, [PlanePart.rightWing]: true } });
    expect(other).toMatchObject({ isLost: false, faults: { ...ALL_SOUND, [PlanePart.leftWing]: true } });
  });

  it("lose nothing further apart, and are both in pieces when their bodies meet", () => {
    expect(sideBySide(12)).toMatchObject({ lost: 0, one: { faults: ALL_SOUND }, other: { faults: ALL_SOUND } });
    expect(sideBySide(0.5).lost).toBe(2);
  });

  it("are both in pieces when one puts its nose into the body of the other, past its wing", () => {
    expect(meeting([4, -3], Math.PI / 2)).toMatchObject({ lost: 2, one: { faults: ALL_SOUND } });
  });

  it("are told of once, when that takes the last wing", () => {
    expect(sideBySide(6)).toMatchObject({ downed: 0 });
    expect(sideBySide(6, [PlanePart.leftWing])).toMatchObject({ downed: 1, lost: 0, one: { isLost: true } });
    expect(sideBySide(6, [PlanePart.leftWing, PlanePart.rightWing])).toMatchObject({ downed: 0 });
  });

  it("go down without health once both wings are gone", () => {
    const plane = new Plane(0, site);
    plane.launch(7);
    plane.tearOff(PlanePart.leftWing);
    expect(plane).toMatchObject({ isWhole: true, lastHit: null });
    plane.tearOff(PlanePart.rightWing);
    expect(plane).toMatchObject({ isWhole: false, isThere: true, state: { isLost: true } });
  });
});
