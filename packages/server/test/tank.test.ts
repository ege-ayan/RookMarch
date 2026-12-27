import type { VehicleSite } from "@rookmarch/shared/maps/game-map";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { Team } from "@rookmarch/shared/team";
import { TANK_TRAITS, TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import { describe, expect, it } from "vitest";

import { Tank } from "#/match/tank.ts";

const { health, replacementTicks } = TANK_TRAITS[TankKind.medium];
const site: VehicleSite<TankKind> = {
  kind: TankKind.medium,
  make: Team.comintern,
  team: Team.comintern,
  place: [20, 14, 20],
  yaw: 0,
};

function age(tank: Tank, ticks: number): void {
  for (let tick = 0; tick < ticks; tick += 1) {
    tank.age();
  }
}

describe("a tank", () => {
  it("is replaced a while after it was destroyed", () => {
    const tank = new Tank(0, site);
    expect(tank.isThere).toBe(true);
    tank.suffer(health);
    expect(tank.isDue).toBe(false);
    age(tank, replacementTicks);
    expect(tank).toMatchObject({ isDue: true, isThere: false });
    tank.renew();
    expect(tank).toMatchObject({ isDue: false, isThere: true, isWhole: true });
  });

  it("that comes later is nobody's, and comes only once", () => {
    const comesAfter = 60;
    const tank = new Tank(0, { ...site, team: null, comesAfter });
    age(tank, TICKS_PER_SECOND * comesAfter - 1);
    expect(tank).toMatchObject({ isDue: false, isThere: false });
    age(tank, 1);
    expect(tank.isDue).toBe(true);
    tank.renew();
    expect(tank).toMatchObject({ isDue: false, isThere: true, isWhole: true, team: null });
    tank.suffer(health);
    age(tank, replacementTicks * 2);
    expect(tank).toMatchObject({ isDue: false, isThere: false });
  });
});
