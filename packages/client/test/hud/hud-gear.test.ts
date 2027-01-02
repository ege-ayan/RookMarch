import { Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Loadout } from "@rookmarch/shared/combat/loadouts";
import { freshSoldier } from "@rookmarch/shared/combat/soldier";
import { Slot } from "@rookmarch/shared/movement/player";
import { expect, test } from "vitest";

import { hudGear } from "#/hud/hud-state.ts";

const LOADOUT: Loadout = {
  primary: Weapon.garand,
  secondary: Weapon.colt,
  blade: Weapon.spade,
  utility: Weapon.grenade,
};

test("a soldier sees all that they carry, and which of it is in their hands", () => {
  const soldier = freshSoldier([0, 0, 0], LOADOUT);
  const held = { ...soldier, arms: { ...soldier.arms, slot: Slot.blade } };
  expect(hudGear({ soldier: held, ride: null }, 0)?.slots).toEqual([
    { key: 1, weapon: LOADOUT.primary, isHeld: false },
    { key: 2, weapon: LOADOUT.secondary, isHeld: false },
    { key: 3, weapon: LOADOUT.blade, isHeld: true },
  ]);
});

test("with the same weapon twice, only the one in the hands counts as held", () => {
  const soldier = freshSoldier([0, 0, 0], LOADOUT);
  const weapons = { ...soldier.arms.weapons, second: LOADOUT.primary };
  const twice = { ...soldier, arms: { ...soldier.arms, weapons, slot: Slot.second } };
  const slots = hudGear({ soldier: twice, ride: null }, 0)?.slots;
  expect(slots?.map(({ isHeld }) => isHeld)).toEqual([false, true, false]);
});
