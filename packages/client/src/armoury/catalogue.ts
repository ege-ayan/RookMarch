import { type HandWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";
import { gearOf, KITS, Kit } from "@rookmarch/shared/combat/kits";
import { ZOMBIE_KINDS } from "@rookmarch/shared/night/zombie-kinds";
import { TEAMS, type Team } from "@rookmarch/shared/team";
import { GUN_KINDS } from "@rookmarch/shared/vehicles/fixed-gun";
import { PLANE_KINDS } from "@rookmarch/shared/vehicles/plane-kinds";
import { VehicleKind } from "@rookmarch/shared/vehicles/seats";
import { TANK_KINDS } from "@rookmarch/shared/vehicles/tank-kinds";

import { TEAM_NAMES } from "../hud/team-names.ts";
import { gunName, vehicleName } from "../hud/vehicle-names.ts";
import { contentsOf, KIT_NAMES, WEAPON_NAMES } from "../hud/weapon-names.ts";
import { type Exhibit, ExhibitType } from "./exhibit.ts";
import { DEAD_STORIES, GUN_STORIES, KIT_STORIES, PLANE_STORIES, TANK_STORIES, WEAPON_STORIES } from "./stories.ts";
import { deadTraits, gunTraits, planeTraits, type Trait, tankTraits, weaponTraits } from "./traits.ts";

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
  classes: "classes",
  weapons: "weapons",
  tanks: "tanks",
  aircraft: "aircraft",
  guns: "guns",
  dead: "dead",
} as const;
export type SectionId = (typeof SectionId)[keyof typeof SectionId];

export const SECTION_IDS: readonly SectionId[] = Object.values(SectionId);

export const SECTION_NAMES: Readonly<Record<SectionId, string>> = {
  [SectionId.classes]: "Classes",
  [SectionId.weapons]: "Weapons",
  [SectionId.tanks]: "Tanks",
  [SectionId.aircraft]: "Aircraft",
  [SectionId.guns]: "Emplacements",
  [SectionId.dead]: "The dead",
};

/** Like with like, and first whatever most people carry. */
const WEAPON_ORDER: readonly HandWeapon[] = [
  Weapon.garand,
  Weapon.gewehr43,
  Weapon.svt40,
  Weapon.springfield,
  Weapon.kar98k,
  Weapon.mosin,
  Weapon.thompson,
  Weapon.mp40,
  Weapon.ppsh,
  Weapon.trenchGun,
  Weapon.drilling,
  Weapon.tozB,
  Weapon.bar,
  Weapon.mg42,
  Weapon.dp27,
  Weapon.springfieldScoped,
  Weapon.kar98kScoped,
  Weapon.mosinScoped,
  Weapon.bazooka,
  Weapon.panzerschreck,
  Weapon.ptrs,
  Weapon.colt,
  Weapon.luger,
  Weapon.tokarev,
  Weapon.spade,
  Weapon.knife,
];

/** All that there is of each. */
export const CATALOGUE: Readonly<Record<SectionId, readonly Entry[]>> = {
  [SectionId.classes]: TEAMS.flatMap((team) => KITS.map((kit) => classEntry(team, kit))),
  [SectionId.weapons]: WEAPON_ORDER.map(weaponEntry),
  [SectionId.tanks]: TEAMS.flatMap((make) =>
    TANK_KINDS.map((kind) => {
      const name = vehicleName({ type: VehicleKind.tank, kind, make });
      const exhibit = { type: ExhibitType.tank, kind, make };
      return { id: slugOf(name), name, team: make, ...TANK_STORIES[kind], traits: tankTraits(kind), exhibit };
    }),
  ),
  [SectionId.aircraft]: TEAMS.flatMap((make) =>
    PLANE_KINDS.map((kind) => {
      const name = vehicleName({ type: VehicleKind.plane, kind, make });
      const exhibit = { type: ExhibitType.plane, kind, make };
      return { id: slugOf(name), name, team: make, ...PLANE_STORIES[kind], traits: planeTraits(kind), exhibit };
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

export function classEntry(team: Team, kit: Kit): Entry {
  const gear = gearOf({ team, kit });
  const name = KIT_NAMES[kit];
  return {
    id: `${slugOf(TEAM_NAMES[team])}-${slugOf(name)}`,
    name,
    team,
    ...KIT_STORIES[kit],
    traits: [{ label: "Carries", value: contentsOf(gear), share: null }, ...weaponTraits(mainWeapon(team, kit))],
    exhibit: { type: ExhibitType.soldier, outfit: { team, kit } },
  };
}

/** What somebody chooses a kit for. */
function mainWeapon(team: Team, kit: Kit): HandWeapon {
  const { first, second } = gearOf({ team, kit });
  return kit === Kit.antiTank && second !== null ? second : first;
}

function weaponEntry(weapon: HandWeapon): Entry {
  const name = WEAPON_NAMES[weapon];
  const owners = TEAMS.filter((team) =>
    KITS.some((kit) => {
      const { first, second } = gearOf({ team, kit });
      return first === weapon || second === weapon;
    }),
  );
  return {
    id: slugOf(name),
    name,
    team: owners.length === 1 ? (owners[0] ?? null) : null,
    ...WEAPON_STORIES[weapon],
    traits: weaponTraits(weapon),
    exhibit: { type: ExhibitType.weapon, weapon },
  };
}

function slugOf(name: string): string {
  return name.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-");
}

function capitalized(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1);
}
