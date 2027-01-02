import { describe, expect, it } from "vitest";

import { ARSENAL, Weapon } from "#/combat/arsenal.ts";
import { type DroppedWeapon, droppedInReach } from "#/combat/dropped-weapons.ts";
import { loaded } from "#/combat/firearm.ts";
import { PRESETS, Trade } from "#/combat/loadouts.ts";
import {
  dropped,
  exchanged,
  freshSoldier,
  laidDownFor,
  needsSupplies,
  resupplied,
  type Soldier,
} from "#/combat/soldier.ts";
import { Slot } from "#/movement/player.ts";
import { Team } from "#/team.ts";

const rifleman = freshSoldier([0, 0, 0], PRESETS[Trade.rifleman][Team.allies]);
const mp40 = { weapon: Weapon.mp40, state: { ...loaded(ARSENAL[Weapon.mp40]), rounds: 7, reserve: 32 } } as const;

function withReserve(soldier: Soldier, reserve: number): Soldier {
  return { ...soldier, arms: { ...soldier.arms, first: { ...soldier.arms.first, reserve } } };
}

describe("a weapon on the ground", () => {
  const at = (x: number, y = 0): DroppedWeapon => ({ weapon: Weapon.mp40, place: [x, y, 0], yaw: 0 });

  it("is in reach of whoever stands beside it, the nearest one first", () => {
    const [near, far] = [at(0.5), at(1.5)];
    expect(droppedInReach([0, 0, 0], [far, near])).toBe(near);
  });

  it("is out of reach from further away, and from another floor", () => {
    expect(droppedInReach([0, 0, 0], [at(2), at(0, 2)])).toBeUndefined();
  });
});

describe("somebody who takes a weapon", () => {
  it("leaves the one that they had in their hands, and has what was left in the other", () => {
    const { soldier, left } = exchanged(rifleman, mp40);
    expect(soldier.arms).toMatchObject({ slot: Slot.first, weapons: { first: Weapon.mp40, second: Weapon.colt } });
    expect(soldier.arms.first).toMatchObject({ rounds: 7, reserve: 32 });
    expect(left?.weapon).toBe(Weapon.garand);
  });

  it("gives up their second weapon while they hold that", () => {
    const armed = { ...rifleman, arms: { ...rifleman.arms, slot: Slot.second } };
    expect(laidDownFor(armed.arms, Weapon.mp40)).toBe(Weapon.colt);
    expect(exchanged(armed, mp40).left?.weapon).toBe(Weapon.colt);
  });

  it("exchanges a blade for a blade, whatever they hold", () => {
    expect(laidDownFor(rifleman.arms, Weapon.axe)).toBe(Weapon.spade);
  });

  it("takes only the ammunition of one that they have already, and no more than they can carry", () => {
    const full = rifleman.arms.first.reserve ?? 0;
    const garand = { weapon: Weapon.garand, state: { ...loaded(ARSENAL[Weapon.garand]), rounds: 3, reserve: 8 } };
    const { soldier, left } = exchanged(withReserve(rifleman, 1), garand);
    expect(soldier.arms.first.reserve).toBe(12);
    expect(left).toBeNull();
    expect(exchanged(withReserve(rifleman, full - 1), garand).soldier.arms.first.reserve).toBe(full);
    expect(exchanged(rifleman, garand)).toEqual({ soldier: rifleman, left: garand });
  });
});

describe("somebody who falls", () => {
  it("lets go of what is in their hands, but of their main weapon rather than of a blade", () => {
    const holding = (slot: Soldier["arms"]["slot"]) =>
      dropped({ ...rifleman, arms: { ...rifleman.arms, slot } }).weapon;
    expect(holding(Slot.first)).toBe(Weapon.garand);
    expect(holding(Slot.second)).toBe(Weapon.colt);
    expect(holding(Slot.blade)).toBe(Weapon.garand);
  });
});

describe("supplies", () => {
  it("fill up what is missing, and are of no use to whoever has everything", () => {
    expect(needsSupplies(rifleman)).toBe(false);
    const spent = withReserve({ ...rifleman, arms: { ...rifleman.arms, thrownLeft: 0 } }, 0);
    expect(needsSupplies(spent)).toBe(true);
    expect(resupplied(spent)).toEqual(rifleman);
  });

  it("hold no second box for whoever has set theirs down", () => {
    const gunner = freshSoldier([0, 0, 0], PRESETS[Trade.gunner][Team.allies]);
    const without = { ...gunner, arms: { ...gunner.arms, thrownLeft: 0 } };
    expect(needsSupplies(without)).toBe(false);
  });
});
