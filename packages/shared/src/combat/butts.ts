import { type HandWeapon, Weapon } from "./arsenal.ts";

/** What a weapon does when its holder strikes with it, and how many ticks that takes. */
export type Butt = { damage: number; ticks: number };

/** A blow lands once this share of its time is over. */
const LANDS_AFTER = 0.34;

/** What has weight strikes hard but slowly. Two blows are enough with a wooden stock, or one to the head. */
const BUTTS: ReadonlyMap<HandWeapon, Butt> = new Map<HandWeapon, Butt>([
  [Weapon.garand, { damage: 62, ticks: 46 }],
  [Weapon.gewehr43, { damage: 60, ticks: 46 }],
  [Weapon.svt40, { damage: 56, ticks: 44 }],
  [Weapon.springfield, { damage: 60, ticks: 44 }],
  [Weapon.kar98k, { damage: 60, ticks: 44 }],
  [Weapon.mosin, { damage: 68, ticks: 48 }],
  // Nobody wants to break their telescope.
  [Weapon.springfieldScoped, { damage: 50, ticks: 48 }],
  [Weapon.kar98kScoped, { damage: 50, ticks: 48 }],
  [Weapon.mosinScoped, { damage: 55, ticks: 50 }],
  [Weapon.thompson, { damage: 52, ticks: 40 }],
  [Weapon.ppsh, { damage: 54, ticks: 40 }],
  // Its stock is a bent wire.
  [Weapon.mp40, { damage: 40, ticks: 36 }],
  [Weapon.bar, { damage: 72, ticks: 56 }],
  [Weapon.dp27, { damage: 70, ticks: 58 }],
  [Weapon.mg42, { damage: 74, ticks: 60 }],
  [Weapon.trenchGun, { damage: 60, ticks: 42 }],
  [Weapon.drilling, { damage: 52, ticks: 42 }],
  [Weapon.tozB, { damage: 58, ticks: 40 }],
  [Weapon.colt, { damage: 42, ticks: 32 }],
  [Weapon.luger, { damage: 34, ticks: 30 }],
  [Weapon.tokarev, { damage: 38, ticks: 30 }],
  [Weapon.bazooka, { damage: 55, ticks: 56 }],
  [Weapon.panzerschreck, { damage: 64, ticks: 62 }],
  [Weapon.ptrs, { damage: 90, ticks: 72 }],
]);

/** Null for a blade, which strikes by itself. */
export function buttOf(weapon: HandWeapon): Butt | null {
  return BUTTS.get(weapon) ?? null;
}

/** How many ticks are left of a blow when it lands. */
export function landingTicks({ ticks }: Butt): number {
  return Math.round(ticks * (1 - LANDS_AFTER));
}
