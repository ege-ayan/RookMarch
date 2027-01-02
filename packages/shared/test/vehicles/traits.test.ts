import { describe, expect, it } from "vitest";

import { STUKA_BOMB } from "#/combat/plane-arms.ts";
import { TEAMS, Team } from "#/team.ts";
import { PLANE_KINDS } from "#/vehicles/plane-kinds.ts";
import { planeTraits } from "#/vehicles/plane-traits.ts";
import { TANK_KINDS, TankKind } from "#/vehicles/tank-kinds.ts";
import { tankTraits } from "#/vehicles/tank-traits.ts";

/** All that come from a base. A car stands beside a road. */
const SPAWNED_KINDS = TANK_KINDS.filter((kind) => kind !== TankKind.car);
const TANKS = TEAMS.flatMap((make) => SPAWNED_KINDS.map((kind) => tankTraits({ kind, make })));
const CARS = TEAMS.map((make) => tankTraits({ kind: TankKind.car, make }));
const PLANES = TEAMS.flatMap((make) => PLANE_KINDS.map((kind) => planeTraits({ kind, make })));
const TIGER = tankTraits({ kind: TankKind.heavy, make: Team.axis });

describe("the vehicles of three nations", () => {
  it("each have guns and numbers of their own", () => {
    expect(new Set(TANKS.map(({ gun }) => gun)).size).toBe(TANKS.length);
    expect(new Set(PLANES.map(({ guns }) => guns)).size).toBe(PLANES.length);
    expect(new Set(TANKS.map(({ health, speed, turretRate }) => `${health} ${speed} ${turretRate}`)).size).toBe(9);
    expect(new Set(PLANES.map(({ health, speed, agility }) => `${health} ${speed.fast} ${agility}`)).size).toBe(9);
  });

  it("leave the Tiger the hardest to break and the slowest", () => {
    for (const other of TANKS.filter((tank) => tank !== TIGER)) {
      expect(TIGER.health / TIGER.armour.front).toBeGreaterThan(other.health / other.armour.front);
      expect(TIGER.speed).toBeLessThan(other.speed);
      expect(TIGER.turretRate).toBeLessThan(other.turretRate);
    }
  });

  it("have light cars that outrun every tank, and carry no gun but that of their second seat", () => {
    for (const { gun, speed, health, isSoft } of CARS) {
      expect(gun).toBeNull();
      expect(isSoft).toBe(true);
      expect(speed).toBeGreaterThan(Math.max(...TANKS.map((tank) => tank.speed)));
      expect(health).toBeLessThan(Math.min(...TANKS.map((tank) => tank.health)));
    }
  });

  it("have flak tanks with a weak point on top", () => {
    for (const make of TEAMS) {
      const flak = tankTraits({ kind: TankKind.flak, make });
      expect(flak.isOpen).toBe(true);
      expect(flak.roof).toBeGreaterThan(2 * tankTraits({ kind: TankKind.medium, make }).roof);
    }
  });

  it("have no tank that stands up to the bomb of a Stuka from above", () => {
    for (const { health, roof } of TANKS) {
      expect(STUKA_BOMB.blast.armour.side * roof).toBeGreaterThanOrEqual(health);
    }
  });
});
