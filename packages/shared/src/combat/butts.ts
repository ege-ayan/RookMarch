import { type HandWeapon, Weapon } from "./arsenal.ts";

/** What a weapon does when its holder strikes with it, and how many ticks that takes. */
export type Butt = { damage: number; ticks: number };

/** A blow lands once this share of its time is over. */
const LANDS_AFTER = 0.34;

/** What has weight strikes hard but slowly. Two blows are enough, or one to the head of someone. */
const BUTTS: ReadonlyMap<HandWeapon, Butt> = new Map<HandWeapon, Butt>([
  [Weapon.garand, { damage: 78, ticks: 46 }],
  [Weapon.gewehr43, { damage: 76, ticks: 46 }],
  [Weapon.svt40, { damage: 74, ticks: 44 }],
  // Nobody wants to break their telescope.
  [Weapon.springfieldScoped, { damage: 65, ticks: 48 }],
  [Weapon.kar98kScoped, { damage: 65, ticks: 48 }],
  [Weapon.mosinScoped, { damage: 70, ticks: 50 }],
  [Weapon.thompson, { damage: 66, ticks: 40 }],
  [Weapon.ppsh, { damage: 68, ticks: 40 }],
  // Its stock is a bent wire.
  [Weapon.mp40, { damage: 56, ticks: 36 }],
  [Weapon.bar, { damage: 86, ticks: 56 }],
  [Weapon.dp27, { damage: 84, ticks: 58 }],
  [Weapon.mg42, { damage: 88, ticks: 60 }],
  [Weapon.trenchGun, { damage: 76, ticks: 42 }],
  [Weapon.drilling, { damage: 70, ticks: 42 }],
  [Weapon.tozB, { damage: 74, ticks: 40 }],
  [Weapon.colt, { damage: 54, ticks: 32 }],
  [Weapon.luger, { damage: 48, ticks: 30 }],
  [Weapon.tokarev, { damage: 52, ticks: 30 }],
  [Weapon.bazooka, { damage: 70, ticks: 56 }],
  [Weapon.panzerschreck, { damage: 78, ticks: 62 }],
  [Weapon.ptrs, { damage: 96, ticks: 72 }],
  [Weapon.sten, { damage: 54, ticks: 36 }],
  [Weapon.greaseGun, { damage: 60, ticks: 38 }],
  [Weapon.m1Carbine, { damage: 68, ticks: 40 }],
  [Weapon.webley, { damage: 58, ticks: 32 }],
  [Weapon.mauserC96, { damage: 52, ticks: 30 }],
  [Weapon.sawnOff, { damage: 60, ticks: 34 }],
  [Weapon.stg44, { damage: 76, ticks: 44 }],
  [Weapon.fg42, { damage: 74, ticks: 44 }],
  [Weapon.bren, { damage: 86, ticks: 56 }],
  [Weapon.browning, { damage: 94, ticks: 66 }],
  [Weapon.auto5, { damage: 74, ticks: 42 }],
  [Weapon.panzerfaust, { damage: 72, ticks: 54 }],
  [Weapon.grenadePistol, { damage: 54, ticks: 34 }],
  [Weapon.flamethrower, { damage: 80, ticks: 60 }],
  [Weapon.arcLamp, { damage: 84, ticks: 58 }],
  [Weapon.icebox, { damage: 90, ticks: 62 }],
  [Weapon.thunderBell, { damage: 140, ticks: 70 }],
  [Weapon.nailer, { damage: 70, ticks: 42 }],
  [Weapon.turnipGun, { damage: 80, ticks: 56 }],
  [Weapon.sawmill, { damage: 120, ticks: 58 }],
  [Weapon.pocket88, { damage: 130, ticks: 74 }],
  [Weapon.moonbeam, { damage: 80, ticks: 56 }],
  [Weapon.pocketOrgan, { damage: 90, ticks: 64 }],
  [Weapon.beehive, { damage: 60, ticks: 46 }],
]);

/** Null for a blade, which strikes by itself. */
export function buttOf(weapon: HandWeapon): Butt | null {
  return BUTTS.get(weapon) ?? null;
}

/** How many ticks are left of a blow when it lands. */
export function landingTicks({ ticks }: Butt): number {
  return Math.round(ticks * (1 - LANDS_AFTER));
}
