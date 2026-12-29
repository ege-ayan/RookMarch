import { Team } from "../team.ts";
import { type HandWeapon, type ThrownWeapon, Weapon } from "./arsenal.ts";

/** What somebody takes into a match: a main weapon, another one, a blade, and one thing for the G key. */
export type Loadout = { primary: HandWeapon; secondary: HandWeapon; blade: HandWeapon; utility: ThrownWeapon };

/** One for each country, as a room may go on to a map with another side. */
export type LoadoutSet = Readonly<Record<Team, Loadout>>;

/** What a loadout makes of a soldier, which is told by their main weapon. */
export const Trade = {
  rifleman: 0,
  assault: 1,
  shotgunner: 2,
  gunner: 3,
  tankHunter: 4,
  marksman: 5,
} as const;
export type Trade = (typeof Trade)[keyof typeof Trade];

export const TRADES: readonly Trade[] = Object.values(Trade);

/** What a country has in its stores for each part of a loadout. */
export type Stores = { readonly [Part in keyof Loadout]: readonly Loadout[Part][] };

const UTILITIES = [
  Weapon.grenade,
  Weapon.smokeGrenade,
  Weapon.ammoBox,
  Weapon.medicineBox,
  Weapon.repairKit,
  Weapon.sandbags,
] as const;

export const STORES: Readonly<Record<Team, Stores>> = {
  [Team.allies]: {
    primary: [
      Weapon.garand,
      Weapon.m1Carbine,
      Weapon.thompson,
      Weapon.greaseGun,
      Weapon.sten,
      Weapon.owen,
      Weapon.trenchGun,
      Weapon.auto5,
      Weapon.bar,
      Weapon.bren,
      Weapon.browning,
      Weapon.springfieldScoped,
      Weapon.bazooka,
      Weapon.piat,
    ],
    secondary: [Weapon.colt, Weapon.webley, Weapon.welrod, Weapon.sawnOff],
    blade: [Weapon.knife, Weapon.spade, Weapon.axe, Weapon.sledgehammer],
    utility: [...UTILITIES, Weapon.signalSmoke],
  },
  [Team.axis]: {
    primary: [
      Weapon.gewehr43,
      Weapon.volkssturmgewehr,
      Weapon.stg44,
      Weapon.mp40,
      Weapon.beretta38,
      Weapon.drilling,
      Weapon.fg42,
      Weapon.mg34,
      Weapon.mg42,
      Weapon.kar98kScoped,
      Weapon.panzerschreck,
    ],
    secondary: [Weapon.luger, Weapon.p38, Weapon.mauserC96, Weapon.grenadePistol, Weapon.panzerfaust],
    blade: [Weapon.knife, Weapon.spade, Weapon.axe, Weapon.sabre],
    utility: [...UTILITIES, Weapon.bouncingMine],
  },
  [Team.comintern]: {
    primary: [
      Weapon.svt40,
      Weapon.avs36,
      Weapon.fedorov,
      Weapon.ppsh,
      Weapon.pps43,
      Weapon.tozB,
      Weapon.dp27,
      Weapon.maximTokarev,
      Weapon.mosinScoped,
      Weapon.ptrs,
    ],
    secondary: [Weapon.tokarev, Weapon.nagant, Weapon.obrez, Weapon.sawnOff],
    blade: [Weapon.knife, Weapon.spade, Weapon.sabre, Weapon.sledgehammer],
    utility: [...UTILITIES, Weapon.molotov],
  },
};

const TRADE_OF: ReadonlyMap<HandWeapon, Trade> = new Map<HandWeapon, Trade>([
  [Weapon.thompson, Trade.assault],
  [Weapon.greaseGun, Trade.assault],
  [Weapon.sten, Trade.assault],
  [Weapon.owen, Trade.assault],
  [Weapon.stg44, Trade.assault],
  [Weapon.mp40, Trade.assault],
  [Weapon.beretta38, Trade.assault],
  [Weapon.fedorov, Trade.assault],
  [Weapon.ppsh, Trade.assault],
  [Weapon.pps43, Trade.assault],
  [Weapon.trenchGun, Trade.shotgunner],
  [Weapon.auto5, Trade.shotgunner],
  [Weapon.drilling, Trade.shotgunner],
  [Weapon.tozB, Trade.shotgunner],
  [Weapon.bar, Trade.gunner],
  [Weapon.bren, Trade.gunner],
  [Weapon.browning, Trade.gunner],
  [Weapon.fg42, Trade.gunner],
  [Weapon.mg34, Trade.gunner],
  [Weapon.mg42, Trade.gunner],
  [Weapon.dp27, Trade.gunner],
  [Weapon.maximTokarev, Trade.gunner],
  [Weapon.bazooka, Trade.tankHunter],
  [Weapon.piat, Trade.tankHunter],
  [Weapon.panzerschreck, Trade.tankHunter],
  [Weapon.ptrs, Trade.tankHunter],
  [Weapon.springfieldScoped, Trade.marksman],
  [Weapon.kar98kScoped, Trade.marksman],
  [Weapon.mosinScoped, Trade.marksman],
]);

export function tradeOf({ primary }: Pick<Loadout, "primary">): Trade {
  return TRADE_OF.get(primary) ?? Trade.rifleman;
}

/** What bots carry, and what everybody finds in their slots at first. */
export const PRESETS: Readonly<Record<Trade, LoadoutSet>> = {
  [Trade.rifleman]: {
    [Team.allies]: loadout(Weapon.garand, Weapon.colt, Weapon.spade, Weapon.grenade),
    [Team.axis]: loadout(Weapon.gewehr43, Weapon.luger, Weapon.spade, Weapon.grenade),
    [Team.comintern]: loadout(Weapon.svt40, Weapon.tokarev, Weapon.spade, Weapon.molotov),
  },
  [Trade.assault]: {
    [Team.allies]: loadout(Weapon.thompson, Weapon.colt, Weapon.knife, Weapon.smokeGrenade),
    [Team.axis]: loadout(Weapon.mp40, Weapon.luger, Weapon.knife, Weapon.smokeGrenade),
    [Team.comintern]: loadout(Weapon.ppsh, Weapon.tokarev, Weapon.knife, Weapon.smokeGrenade),
  },
  [Trade.shotgunner]: {
    [Team.allies]: loadout(Weapon.trenchGun, Weapon.webley, Weapon.axe, Weapon.sandbags),
    [Team.axis]: loadout(Weapon.drilling, Weapon.p38, Weapon.axe, Weapon.bouncingMine),
    [Team.comintern]: loadout(Weapon.tozB, Weapon.nagant, Weapon.sabre, Weapon.sandbags),
  },
  [Trade.gunner]: {
    [Team.allies]: loadout(Weapon.bar, Weapon.colt, Weapon.knife, Weapon.ammoBox),
    [Team.axis]: loadout(Weapon.mg42, Weapon.p38, Weapon.knife, Weapon.ammoBox),
    [Team.comintern]: loadout(Weapon.dp27, Weapon.tokarev, Weapon.knife, Weapon.ammoBox),
  },
  [Trade.tankHunter]: {
    [Team.allies]: loadout(Weapon.bazooka, Weapon.colt, Weapon.spade, Weapon.repairKit),
    [Team.axis]: loadout(Weapon.panzerschreck, Weapon.mauserC96, Weapon.spade, Weapon.repairKit),
    [Team.comintern]: loadout(Weapon.ptrs, Weapon.tokarev, Weapon.spade, Weapon.repairKit),
  },
  [Trade.marksman]: {
    [Team.allies]: loadout(Weapon.springfieldScoped, Weapon.colt, Weapon.knife, Weapon.signalSmoke),
    [Team.axis]: loadout(Weapon.kar98kScoped, Weapon.p38, Weapon.knife, Weapon.medicineBox),
    [Team.comintern]: loadout(Weapon.mosinScoped, Weapon.nagant, Weapon.knife, Weapon.medicineBox),
  },
};

function loadout(primary: HandWeapon, secondary: HandWeapon, blade: HandWeapon, utility: ThrownWeapon): Loadout {
  return { primary, secondary, blade, utility };
}

/** Whether a country can hand out all of this. */
export function isIssued(team: Team, { primary, secondary, blade, utility }: Loadout): boolean {
  const stores = STORES[team];
  return (
    stores.primary.includes(primary) &&
    stores.secondary.includes(secondary) &&
    stores.blade.includes(blade) &&
    stores.utility.includes(utility)
  );
}
