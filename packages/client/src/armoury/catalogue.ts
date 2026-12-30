import { type HandWeapon, type ThrownWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";
import { PRESETS, STORES, TRADES, type Trade } from "@rookmarch/shared/combat/loadouts";
import { ZOMBIE_KINDS } from "@rookmarch/shared/night/zombie-kinds";
import { TEAMS, Team } from "@rookmarch/shared/team";
import { GUN_KINDS } from "@rookmarch/shared/vehicles/fixed-gun";
import { PLANE_KINDS } from "@rookmarch/shared/vehicles/plane-kinds";
import { VehicleKind } from "@rookmarch/shared/vehicles/seats";
import { TANK_KINDS } from "@rookmarch/shared/vehicles/tank-kinds";
import type { VehicleModel } from "@rookmarch/shared/vehicles/vehicle-model";

import { TEAM_NAMES } from "../hud/team-names.ts";
import { gunName, vehicleName } from "../hud/vehicle-names.ts";
import { contentsOf, TRADE_NAMES, WEAPON_NAMES } from "../hud/weapon-names.ts";
import { type Exhibit, ExhibitType } from "./exhibit.ts";
import { slugOf } from "./slug.ts";
import { DEAD_STORIES, EQUIPMENT_STORIES, GUN_STORIES, TRADE_STORIES, WEAPON_STORIES } from "./stories.ts";
import { deadTraits, equipmentTraits, gunTraits, type Trait, traitsOfVehicle, weaponTraits } from "./traits.ts";
import { vehicleStory } from "./vehicle-stories.ts";

/** Something to look at, with all that there is to say about it. */
export type Entry = {
  /** Its own among all entries, fit for an address. */
  id: string;
  name: string;
  /** Null for what more than one side has, or none. */
  team: Team | null;
  role: string;
  text: string;
  traits: readonly Trait[];
  exhibit: Exhibit;
};

export const SectionId = {
  weapons: "weapons",
  equipment: "equipment",
  loadouts: "loadouts",
  tanks: "tanks",
  aircraft: "aircraft",
  guns: "guns",
  dead: "dead",
} as const;
export type SectionId = (typeof SectionId)[keyof typeof SectionId];

export const SECTION_IDS: readonly SectionId[] = Object.values(SectionId);

export const SECTION_NAMES: Readonly<Record<SectionId, string>> = {
  [SectionId.weapons]: "Weapons",
  [SectionId.equipment]: "Equipment",
  [SectionId.loadouts]: "Loadouts",
  [SectionId.tanks]: "Tanks and cars",
  [SectionId.aircraft]: "Aircraft",
  [SectionId.guns]: "Emplacements",
  [SectionId.dead]: "The dead",
};

/** Like with like, and first whatever most people carry. */
const WEAPON_ORDER: readonly HandWeapon[] = [
  Weapon.garand,
  Weapon.gewehr43,
  Weapon.svt40,
  Weapon.m1Carbine,
  Weapon.volkssturmgewehr,
  Weapon.avs36,
  Weapon.fedorov,
  Weapon.stg44,
  Weapon.thompson,
  Weapon.mp40,
  Weapon.ppsh,
  Weapon.greaseGun,
  Weapon.sten,
  Weapon.owen,
  Weapon.beretta38,
  Weapon.pps43,
  Weapon.trenchGun,
  Weapon.auto5,
  Weapon.drilling,
  Weapon.tozB,
  Weapon.bar,
  Weapon.fg42,
  Weapon.bren,
  Weapon.browning,
  Weapon.mg34,
  Weapon.mg42,
  Weapon.dp27,
  Weapon.maximTokarev,
  Weapon.springfieldScoped,
  Weapon.kar98kScoped,
  Weapon.mosinScoped,
  Weapon.bazooka,
  Weapon.piat,
  Weapon.panzerschreck,
  Weapon.ptrs,
  Weapon.panzerfaust,
  Weapon.grenadePistol,
  Weapon.colt,
  Weapon.luger,
  Weapon.p38,
  Weapon.tokarev,
  Weapon.webley,
  Weapon.nagant,
  Weapon.welrod,
  Weapon.mauserC96,
  Weapon.sawnOff,
  Weapon.obrez,
  Weapon.spade,
  Weapon.knife,
  Weapon.axe,
  Weapon.sabre,
  Weapon.sledgehammer,
  Weapon.pitchfork,
  Weapon.flamethrower,
  Weapon.arcLamp,
  Weapon.icebox,
  Weapon.thunderBell,
  Weapon.nailer,
  Weapon.turnipGun,
  Weapon.sawmill,
  Weapon.pocket88,
  Weapon.scythe,
  Weapon.moonbeam,
  Weapon.champagne,
  Weapon.typewriter,
];

/** What goes on the G key, and who hands it out. That of the Allies stands for what everybody has. */
const EQUIPMENT: readonly (readonly [ThrownWeapon, Team])[] = [
  [Weapon.grenade, Team.allies],
  [Weapon.smokeGrenade, Team.allies],
  [Weapon.ammoBox, Team.allies],
  [Weapon.medicineBox, Team.allies],
  [Weapon.repairKit, Team.allies],
  [Weapon.sandbags, Team.allies],
  [Weapon.signalSmoke, Team.allies],
  [Weapon.bouncingMine, Team.axis],
  [Weapon.molotov, Team.comintern],
  [Weapon.alarmClock, Team.allies],
  [Weapon.snowGlobe, Team.allies],
];

/** All that there is of each. */
export const CATALOGUE: Readonly<Record<SectionId, readonly Entry[]>> = {
  [SectionId.weapons]: WEAPON_ORDER.map(weaponEntry),
  [SectionId.equipment]: EQUIPMENT.map(([weapon, make]) => equipmentEntry(weapon, make)),
  [SectionId.loadouts]: TEAMS.flatMap((team) => TRADES.map((trade) => loadoutEntry(team, trade))),
  [SectionId.tanks]: TEAMS.flatMap((make) =>
    TANK_KINDS.map((kind) => {
      return vehicleEntry({ type: VehicleKind.tank, kind, make }, { type: ExhibitType.tank, kind, make });
    }),
  ),
  [SectionId.aircraft]: TEAMS.flatMap((make) =>
    PLANE_KINDS.map((kind) => {
      return vehicleEntry({ type: VehicleKind.plane, kind, make }, { type: ExhibitType.plane, kind, make });
    }),
  ),
  [SectionId.guns]: TEAMS.flatMap((make) =>
    GUN_KINDS.map((kind) => {
      const name = capitalized(gunName({ kind, make }));
      const exhibit = { type: ExhibitType.gun, kind, make };
      // One of them is also carried about.
      return { id: `fixed-${slugOf(name)}`, name, team: make, ...GUN_STORIES[kind], traits: gunTraits(kind), exhibit };
    }),
  ),
  [SectionId.dead]: ZOMBIE_KINDS.map((kind) => {
    const { name, role, text } = DEAD_STORIES[kind];
    const exhibit = { type: ExhibitType.zombie, kind };
    return { id: slugOf(name), name, team: null, role, text, traits: deadTraits(kind), exhibit };
  }),
};

/** One of those that everybody finds in their slots at first. */
function loadoutEntry(team: Team, trade: Trade): Entry {
  const loadout = PRESETS[trade][team];
  const name = TRADE_NAMES[trade];
  return {
    id: `${slugOf(TEAM_NAMES[team])}-${slugOf(name)}`,
    name,
    team,
    ...TRADE_STORIES[trade],
    traits: [{ label: "Carries", value: contentsOf(loadout), share: null }, ...weaponTraits(loadout.primary)],
    exhibit: { type: ExhibitType.soldier, team, weapon: loadout.primary },
  };
}

function equipmentEntry(weapon: ThrownWeapon, make: Team): Entry {
  const name = WEAPON_NAMES[weapon];
  return {
    id: slugOf(name),
    name,
    team: onlyOwner((team) => STORES[team].utility.includes(weapon)),
    ...EQUIPMENT_STORIES[weapon],
    traits: equipmentTraits(weapon),
    exhibit: { type: ExhibitType.equipment, weapon, make },
  };
}

function vehicleEntry(model: VehicleModel, exhibit: Exhibit): Entry {
  const name = vehicleName(model);
  return { id: slugOf(name), name, team: model.make, ...vehicleStory(model), traits: traitsOfVehicle(model), exhibit };
}

function weaponEntry(weapon: HandWeapon): Entry {
  const name = WEAPON_NAMES[weapon];
  return {
    id: slugOf(name),
    name,
    team: onlyOwner((team) => {
      const { primary, secondary, blade } = STORES[team];
      return [...primary, ...secondary, ...blade].includes(weapon);
    }),
    ...WEAPON_STORIES[weapon],
    traits: weaponTraits(weapon),
    exhibit: { type: ExhibitType.weapon, weapon },
  };
}

/** The team that has something which no other one has, or null. */
function onlyOwner(has: (team: Team) => boolean): Team | null {
  const owners = TEAMS.filter(has);
  return owners.length === 1 ? (owners[0] ?? null) : null;
}

function capitalized(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1);
}
