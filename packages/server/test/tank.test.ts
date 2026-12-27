import type { VehicleSite } from "@rookmarch/shared/maps/game-map";
import { Team } from "@rookmarch/shared/team";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import { tankTraits } from "@rookmarch/shared/vehicles/tank-traits";
import { describe, expect, it } from "vitest";

import { Tank } from "#/match/tank.ts";

const site: VehicleSite<TankKind> = {
  kind: TankKind.medium,
  make: Team.comintern,
  place: [20, 14, 20],
  yaw: 0,
};
const { health, replacementTicks } = tankTraits(site);

function age(tank: Tank, ticks: number): void {
  for (let tick = 0; tick < ticks; tick += 1) {
    tank.age();
  }
}

describe("a tank", () => {
  it("is nowhere until it is needed, and replaced a while after it was destroyed", () => {
    const tank = new Tank(0, site);
    expect(tank).toMatchObject({ isReady: true, isThere: false });
    tank.deploy(site);
    expect(tank).toMatchObject({ isReady: false, isThere: true, isWhole: true });
    expect(tank.kept.waitTicks).toBeNull();
    expect(tank.suffer(health)).toBe(true);
    expect(tank).toMatchObject({ isReady: false, isThere: true, isWhole: false });
    age(tank, replacementTicks - 1);
    expect(tank).toMatchObject({ isReady: false, isThere: false, kept: { waitTicks: 1 } });
    age(tank, 1);
    expect(tank.isReady).toBe(true);
  });
});
