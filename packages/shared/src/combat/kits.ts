import { Team } from "../team.ts";
import { type HandWeapon, type ThrownWeapon, Weapon } from "./arsenal.ts";

/** What a soldier goes into battle with, balanced as a whole. A rifleman has the choice between two rifles. */
export const Kit = {
  rifleman: 0,
  boltRifleman: 1,
  shockTrooper: 2,
  shotgunner: 3,
  support: 4,
  antiTank: 5,
  sniper: 6,
} as const;
export type Kit = (typeof Kit)[keyof typeof Kit];

export const KITS: readonly Kit[] = Object.values(Kit);

/** So many people of a team can be snipers. */
export const MOST_SNIPERS = 2;

export type Gear = {
  first: HandWeapon;
  /** Null for whoever has only one weapon. */
  second: HandWeapon | null;
  /** Null for whoever has nothing to throw. */
  thrown: { weapon: ThrownWeapon; count: number } | null;
  /** How many walls of sandbags they can put up in one life. */
  sandbags: number;
};

/** Whose side a soldier is on, and which kit they carry. Together these tell their gear. */
export type Outfit = { team: Team; kit: Kit };

const FRAGS = { weapon: Weapon.grenade, count: 2 } as const;
const ONE_FRAG = { weapon: Weapon.grenade, count: 1 } as const;
const SMOKE = { weapon: Weapon.smokeGrenade, count: 2 } as const;
const AMMO_BOX = { weapon: Weapon.ammoBox, count: 1 } as const;

const GEAR: Readonly<Record<Team, Readonly<Record<Kit, Gear>>>> = {
  [Team.allies]: {
    [Kit.rifleman]: { first: Weapon.garand, second: Weapon.spade, thrown: FRAGS, sandbags: 0 },
    [Kit.boltRifleman]: { first: Weapon.springfield, second: Weapon.spade, thrown: FRAGS, sandbags: 0 },
    [Kit.shockTrooper]: { first: Weapon.thompson, second: Weapon.colt, thrown: SMOKE, sandbags: 0 },
    [Kit.shotgunner]: { first: Weapon.trenchGun, second: Weapon.knife, thrown: ONE_FRAG, sandbags: 0 },
    [Kit.support]: { first: Weapon.bar, second: Weapon.colt, thrown: AMMO_BOX, sandbags: 2 },
    [Kit.antiTank]: { first: Weapon.colt, second: Weapon.bazooka, thrown: null, sandbags: 0 },
    [Kit.sniper]: { first: Weapon.springfieldScoped, second: null, thrown: null, sandbags: 0 },
  },
  [Team.axis]: {
    [Kit.rifleman]: { first: Weapon.gewehr43, second: Weapon.spade, thrown: FRAGS, sandbags: 0 },
    [Kit.boltRifleman]: { first: Weapon.kar98k, second: Weapon.spade, thrown: FRAGS, sandbags: 0 },
    [Kit.shockTrooper]: { first: Weapon.mp40, second: Weapon.luger, thrown: SMOKE, sandbags: 0 },
    [Kit.shotgunner]: { first: Weapon.drilling, second: Weapon.knife, thrown: ONE_FRAG, sandbags: 0 },
    [Kit.support]: { first: Weapon.mg42, second: Weapon.luger, thrown: AMMO_BOX, sandbags: 2 },
    [Kit.antiTank]: { first: Weapon.luger, second: Weapon.panzerschreck, thrown: null, sandbags: 0 },
    [Kit.sniper]: { first: Weapon.kar98kScoped, second: null, thrown: null, sandbags: 0 },
  },
  [Team.comintern]: {
    [Kit.rifleman]: { first: Weapon.svt40, second: Weapon.spade, thrown: FRAGS, sandbags: 0 },
    [Kit.boltRifleman]: { first: Weapon.mosin, second: Weapon.spade, thrown: FRAGS, sandbags: 0 },
    [Kit.shockTrooper]: { first: Weapon.ppsh, second: Weapon.tokarev, thrown: SMOKE, sandbags: 0 },
    [Kit.shotgunner]: { first: Weapon.tozB, second: Weapon.knife, thrown: ONE_FRAG, sandbags: 0 },
    [Kit.support]: { first: Weapon.dp27, second: Weapon.tokarev, thrown: AMMO_BOX, sandbags: 2 },
    [Kit.antiTank]: { first: Weapon.tokarev, second: Weapon.ptrs, thrown: null, sandbags: 0 },
    [Kit.sniper]: { first: Weapon.mosinScoped, second: null, thrown: null, sandbags: 0 },
  },
};

export function gearOf({ team, kit }: Outfit): Gear {
  return GEAR[team][kit];
}
