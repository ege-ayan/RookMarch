import { ARSENAL, type HandWeapon } from "@rookmarch/shared/combat/arsenal";
import { armourDamageOf, type FirearmState } from "@rookmarch/shared/combat/firearm";
import type { Arms, HeldSlot } from "@rookmarch/shared/combat/soldier";
import { Slot } from "@rookmarch/shared/movement/player";

/** What takes at least this much from the side of a tank is worth firing at one. */
const ARMOUR_DAMAGE = 150;

/** One of the weapons that somebody carries. */
export type Choice = { slot: HeldSlot; weapon: HandWeapon; state: FirearmState };

/** What to shoot at tanks with, null for whoever has nothing left for them. */
export function launcherOf(arms: Arms): Choice | null {
  return firearmsOf(arms).find((choice) => isLauncher(choice.weapon) && !isSpent(choice.state)) ?? null;
}

/** What to fight people with: rockets are too dear for them, and at the very end there is always the blade. */
export function weaponForPeople(arms: Arms): Choice {
  const usable = firearmsOf(arms).find(({ weapon, state }) => !(isRocket(weapon) || isSpent(state)));
  return usable ?? { slot: Slot.blade, weapon: arms.weapons.blade, state: arms.blade };
}

/** Whether somebody has to look for ammunition soon: their main weapon has nothing left but what is in it. */
export function isShortOfAmmunition({ first }: Arms): boolean {
  return first.reserve === 0;
}

function firearmsOf({ weapons, first, second }: Arms): Choice[] {
  const other: Choice = { slot: Slot.second, weapon: weapons.second, state: second };
  return weapons.first === null ? [other] : [{ slot: Slot.first, weapon: weapons.first, state: first }, other];
}

function isLauncher(weapon: HandWeapon): boolean {
  return armourDamageOf(ARSENAL[weapon]).side >= ARMOUR_DAMAGE;
}

function isRocket(weapon: HandWeapon): boolean {
  return isLauncher(weapon) && ARSENAL[weapon].blast !== null;
}

function isSpent({ rounds, reserve }: FirearmState): boolean {
  return rounds === 0 && reserve === 0;
}
