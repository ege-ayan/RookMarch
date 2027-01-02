import { HAND_WEAPONS, Weapon } from "@rookmarch/shared/combat/arsenal";
import { STORES } from "@rookmarch/shared/combat/loadouts";
import { TEAMS, Team } from "@rookmarch/shared/team";
import { GUN_KINDS } from "@rookmarch/shared/vehicles/fixed-gun";
import { PLANE_KINDS, PlaneKind } from "@rookmarch/shared/vehicles/plane-kinds";
import { TANK_KINDS, TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import { planeModel, tankModel } from "@rookmarch/shared/vehicles/vehicle-model";
import { describe, expect, it } from "vitest";

import { CATALOGUE, SECTION_IDS } from "#/armoury/catalogue.ts";
import { ExhibitType } from "#/armoury/exhibit.ts";
import {
  equipmentTraits,
  gunTraits,
  type Trait,
  traitsOfTank,
  traitsOfVehicle,
  weaponTraits,
} from "#/armoury/traits.ts";
import { xrayed } from "#/armoury/xray.ts";

const labels = (traits: readonly Trait[]): string[] => traits.map(({ label }) => label);
const told = (traits: readonly Trait[], wanted: string): string | undefined =>
  traits.find(({ label }) => label === wanted)?.value;

describe("the numbers in the armoury", () => {
  it("have bars that are neither longer than full nor shorter than empty", () => {
    const all = [
      ...HAND_WEAPONS.map(weaponTraits),
      ...GUN_KINDS.map(gunTraits),
      ...TEAMS.flatMap((make) => [
        ...TANK_KINDS.map((kind) => traitsOfVehicle(tankModel({ kind, make }))),
        ...PLANE_KINDS.map((kind) => traitsOfVehicle(planeModel({ kind, make }))),
      ]),
    ];
    for (const traits of all) {
      expect(traits.length).toBeGreaterThan(1);
      for (const { value, share } of traits) {
        expect(value).not.toMatch(/NaN|undefined|Infinity/);
        expect(share ?? 0).toBeGreaterThanOrEqual(0);
        expect(share ?? 0).toBeLessThanOrEqual(1);
      }
    }
  });

  it("say what is special about a weapon", () => {
    expect(told(weaponTraits(Weapon.spade), "Magazine")).toBe("Never empty");
    expect(told(weaponTraits(Weapon.trenchGun), "Damage")).toMatch(/^\d+ × \d+$/);
    expect(labels(weaponTraits(Weapon.bazooka))).toContain("Anti-tank");
    expect(labels(weaponTraits(Weapon.bazooka))).not.toContain("Rate of fire");
    expect(told(weaponTraits(Weapon.garand), "Carried")).toMatch(/more magazines$/);
  });

  it("say what equipment does, and where more of it comes from", () => {
    expect(told(equipmentTraits(Weapon.grenade), "Damage")).toMatch(/within/);
    expect(labels(equipmentTraits(Weapon.ammoBox))).not.toContain("Damage");
    expect(told(equipmentTraits(Weapon.ammoBox), "Ammo box")).toBe("Has none of these");
    expect(told(equipmentTraits(Weapon.bouncingMine), "Damage")).toBeDefined();
  });

  it("tell a car from a tank, and an open turret from a closed one", () => {
    const tank = (kind: TankKind) => traitsOfTank({ kind, make: Team.allies });
    expect(labels(tank(TankKind.car))).toContain("Seats");
    expect(labels(tank(TankKind.medium))).toContain("Turret");
    expect(labels(tank(TankKind.medium))).not.toContain("Weak spot");
    expect(labels(tank(TankKind.flak))).toContain("Weak spot");
  });
});

describe("what can be looked into", () => {
  const tank = (kind: TankKind, make: Team) => xrayed({ type: ExhibitType.tank, kind, make });

  it("has armour all around only if it is a tank", () => {
    expect(tank(TankKind.heavy, Team.axis)?.plates).toHaveLength(4);
    expect(tank(TankKind.car, Team.allies)?.plates).toBeNull();
    expect(tank(TankKind.car, Team.comintern)?.framing).not.toEqual(tank(TankKind.car, Team.allies)?.framing);
  });

  it("stands more hits in front than behind", () => {
    const plates = tank(TankKind.heavy, Team.axis)?.plates ?? [];
    const hits = new Map(plates.map(({ side, hits: count }) => [side, count]));
    expect(hits.get("front")).toBeGreaterThan(hits.get("rear") ?? 0);
  });

  it("tells only of what is really in there", () => {
    const exhibits = [
      { type: ExhibitType.tank, kind: TankKind.medium, make: Team.allies },
      { type: ExhibitType.plane, kind: PlaneKind.fighter, make: Team.allies },
      { type: ExhibitType.weapon, weapon: Weapon.garand },
    ] as const;
    for (const exhibit of exhibits) {
      const xray = xrayed(exhibit);
      const found = new Set(xray?.build().insides.map(({ inside }) => inside));
      const stories = xray?.stories() ?? [];
      expect(stories.length).toBeGreaterThan(2);
      expect(stories.every(({ inside }) => found.has(inside))).toBe(true);
      expect(xrayed(exhibit)).toBe(xray);
    }
  });

  it("is nothing without an inside", () => {
    expect(xrayed({ type: ExhibitType.weapon, weapon: Weapon.spade })).toBeNull();
    expect(xrayed({ type: ExhibitType.equipment, weapon: Weapon.grenade, make: Team.allies })).toBeNull();
  });
});

describe("the catalogue", () => {
  const entries = SECTION_IDS.flatMap((section) => CATALOGUE[section]);

  it("shows everything once, with a name, a story and numbers", () => {
    expect(new Set(entries.map(({ id }) => id)).size).toBe(entries.length);
    for (const { name, role, text, traits } of entries) {
      expect([name, role, text].every((words) => words.length > 0)).toBe(true);
      expect(traits.length).toBeGreaterThan(0);
    }
  });

  it("holds every weapon that a country has", () => {
    const shown = new Set(CATALOGUE.weapons.map(({ exhibit }) => "weapon" in exhibit && exhibit.weapon));
    for (const { primary, secondary, blade } of TEAMS.map((team) => STORES[team])) {
      expect([...primary, ...secondary, ...blade].filter((weapon) => !shown.has(weapon))).toEqual([]);
    }
  });
});
