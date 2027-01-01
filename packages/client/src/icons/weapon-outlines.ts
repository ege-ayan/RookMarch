import { HAND_WEAPONS, type HandWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";
import { KillMeans } from "@rookmarch/shared/protocol/server-message";
import { Team } from "@rookmarch/shared/team";
import { GUN_TRAITS, GunKind } from "@rookmarch/shared/vehicles/fixed-gun";
import { planeTraits } from "@rookmarch/shared/vehicles/plane-traits";
import { VehicleKind } from "@rookmarch/shared/vehicles/seats";
import { tankTraits } from "@rookmarch/shared/vehicles/tank-traits";
import type { VehicleModel } from "@rookmarch/shared/vehicles/vehicle-model";

import { GUN_MODELS, GUN_VOXEL_METRES } from "../scene/guns/gun-models.ts";
import { WEAPON_MODELS } from "../scene/weapons/weapon-models.ts";
import { type Aspect, fromTheRight, laidDown, laidOnEdge, type Outline, outlineOf } from "./outline.ts";
import {
  AIR_STRIKE,
  AMMO_BOX,
  BANDAGE,
  BOLT,
  BOMB,
  BOTTLE,
  BULLET,
  CLAWS,
  CLOCK,
  CRASH,
  DAGGER,
  DEMOLITION,
  DROP,
  EXPLOSION,
  FALL,
  FALLING_AIRCRAFT,
  GRENADE,
  HORNS,
  MINE,
  SANDBAGS,
  SHELLS,
  SIGNAL_SMOKE,
  SKULL,
  SMOKE_CAN,
  SNOW_GLOBE,
  SPANNER,
  SPLINTERS,
  TRACK_OVER,
} from "./pixel-icons.ts";
import { EVERY_VEHICLE, vehicleOutline } from "./vehicle-outlines.ts";

/** Every way to die has a sign of its own. */
export const MEANS_OUTLINES: Readonly<Record<KillMeans, Outline>> = {
  [KillMeans.shot]: BULLET,
  [KillMeans.headshot]: SKULL,
  [KillMeans.blast]: EXPLOSION,
  [KillMeans.crush]: TRACK_OVER,
  [KillMeans.downed]: FALLING_AIRCRAFT,
  [KillMeans.crash]: CRASH,
  [KillMeans.blade]: DAGGER,
  [KillMeans.fall]: FALL,
  [KillMeans.mauled]: CLAWS,
};

/** Blades are modelled as they are held, with their points up. */
const OTHER_ASPECTS = new Map<HandWeapon, Aspect>([
  [Weapon.spade, laidDown],
  [Weapon.knife, laidOnEdge],
  [Weapon.axe, laidOnEdge],
  [Weapon.sabre, laidOnEdge],
  [Weapon.sledgehammer, laidOnEdge],
  [Weapon.pitchfork, laidDown],
  [Weapon.scythe, laidOnEdge],
]);

/** Guns that stand on the ground, by the best known of each kind. */
const EMPLACED = [
  [GunKind.flak, Team.allies],
  [GunKind.machineGun, Team.comintern],
  [GunKind.heavy, Team.axis],
] as const;

/** What says nothing as a mere shape, or is none. */
const AS_PIXELS: readonly (readonly [Weapon, Outline])[] = [
  [Weapon.grenade, GRENADE],
  [Weapon.smokeGrenade, SMOKE_CAN],
  [Weapon.ammoBox, AMMO_BOX],
  [Weapon.charge, DEMOLITION],
  [Weapon.ram, CRASH],
  [Weapon.horns, HORNS],
  [Weapon.bile, DROP],
  [Weapon.card, DEMOLITION],
  [Weapon.molotov, BOTTLE],
  [Weapon.alarmClock, CLOCK],
  [Weapon.clockwork, CLOCK],
  [Weapon.barrage, SHELLS],
  [Weapon.blockbuster, BOMB],
  [Weapon.chandelier, CRASH],
  [Weapon.clockGun, BULLET],
  [Weapon.snowGlobe, SNOW_GLOBE],
  [Weapon.blizzard, SNOW_GLOBE],
  [Weapon.satchel, DEMOLITION],
  [Weapon.spark, BOLT],
  [Weapon.gob, DROP],
  [Weapon.medicineBox, BANDAGE],
  [Weapon.repairKit, SPANNER],
  [Weapon.sandbags, SANDBAGS],
  [Weapon.signalSmoke, SIGNAL_SMOKE],
  [Weapon.bouncingMine, MINE],
  [Weapon.airStrike, AIR_STRIKE],
  [Weapon.mineBurst, SPLINTERS],
  [Weapon.dud, BOMB],
];

const VEHICLES_BY_ARMS: ReadonlyMap<Weapon, VehicleModel> = new Map(
  EVERY_VEHICLE.flatMap((model) => armsOf(model).map((weapon) => [weapon, model] as const)),
);

/** Worked out once, when the first of them is asked for. */
let drawings: ReadonlyMap<Weapon, Outline> | null = null;

/** What a weapon looks like. Those of a vehicle look like that. */
export function weaponOutline(weapon: Weapon): Outline {
  const vehicle = vehicleArmedWith(weapon);
  if (vehicle !== null) {
    return vehicleOutline(vehicle);
  }
  drawings ??= new Map([...drawnByHand(), ...drawnOnTheGround(), ...AS_PIXELS]);
  return drawings.get(weapon) ?? BULLET;
}

/** The only vehicle that has these guns or bombs, or null. */
export function vehicleArmedWith(weapon: Weapon): VehicleModel | null {
  return VEHICLES_BY_ARMS.get(weapon) ?? null;
}

/** What killed somebody besides the weapon itself. A plain shot needs no other sign. */
export function meansOutline(means: KillMeans, weapon: Weapon | null): Outline | null {
  if (means === KillMeans.shot && weapon !== null) {
    return null;
  }
  return means === KillMeans.blast && isBomb(weapon) ? BOMB : MEANS_OUTLINES[means];
}

function isBomb(weapon: Weapon | null): boolean {
  const vehicle = weapon === null ? null : vehicleArmedWith(weapon);
  return vehicle?.type === VehicleKind.plane && planeTraits(vehicle).bombs === weapon;
}

function armsOf(model: VehicleModel): Weapon[] {
  if (model.type === VehicleKind.tank) {
    const { gun, machineGun } = tankTraits(model);
    // The gun on top of a tank is on many others too.
    return [gun ?? machineGun].filter((weapon) => weapon !== Weapon.machineGun);
  }
  const { guns, bombs } = planeTraits(model);
  return bombs === null ? [guns] : [guns, bombs];
}

function drawnByHand(): (readonly [Weapon, Outline])[] {
  return HAND_WEAPONS.map((weapon) => {
    const aspect = OTHER_ASPECTS.get(weapon) ?? fromTheRight;
    return [weapon, outlineOf([{ solids: WEAPON_MODELS[weapon] }], aspect)] as const;
  });
}

function drawnOnTheGround(): (readonly [Weapon, Outline])[] {
  return EMPLACED.map(([kind, make]) => {
    const { base, mount, barrel } = GUN_MODELS[kind][make];
    const { weapon, mount: height } = GUN_TRAITS[kind];
    const at = [0, height / GUN_VOXEL_METRES, 0] as const;
    return [
      weapon,
      outlineOf([{ solids: base }, { solids: barrel, at }, { solids: mount, at }], fromTheRight),
    ] as const;
  });
}
