import { describe, expect, it } from "vitest";

import { STUKA_BOMB } from "#/combat/plane-arms.ts";
import { TEAMS, Team } from "#/team.ts";
import { PLANE_KINDS } from "#/vehicles/plane-kinds.ts";
import { planeTraits } from "#/vehicles/plane-traits.ts";
import { TANK_KINDS, TankKind } from "#/vehicles/tank-kinds.ts";
import { tankTraits } from "#/vehicles/tank-traits.ts";

const TANKS = TEAMS.flatMap((make) => TANK_KINDS.map((kind) => tankTraits({ kind, make })));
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

  it("have no tank that stands up to the bomb of a Stuka from above", () => {
    // What comes from above counts as a hit from the side.
    for (const { health, armour } of TANKS) {
      expect(STUKA_BOMB.blast.armour.side * armour.side).toBeGreaterThanOrEqual(health);
    }
  });
});
