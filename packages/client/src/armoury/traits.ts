import { ARSENAL, type ThrownWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";
import { type ArmourDamage, armourDamageOf, type Firearm } from "@rookmarch/shared/combat/firearm";
import { UTILITIES } from "@rookmarch/shared/combat/utilities";
import type { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { ZOMBIE_TRAITS } from "@rookmarch/shared/night/zombie-traits";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { TEAMS } from "@rookmarch/shared/team";
import { GUN_TRAITS, type GunKind } from "@rookmarch/shared/vehicles/fixed-gun";
import { PLANE_KINDS, type PlaneType } from "@rookmarch/shared/vehicles/plane-kinds";
import { type PlaneTraits, planeTraits } from "@rookmarch/shared/vehicles/plane-traits";
import { VehicleKind } from "@rookmarch/shared/vehicles/seats";
import { TANK_KINDS, type TankType } from "@rookmarch/shared/vehicles/tank-kinds";
import { type TankTraits, tankTraits } from "@rookmarch/shared/vehicles/tank-traits";
import type { VehicleModel } from "@rookmarch/shared/vehicles/vehicle-model";

import { WEAPON_NAMES } from "../hud/weapon-names.ts";

/** One thing worth comparing. `share` is how it does next to the best of its kind, null for what is no contest. */
export type Trait = { label: string; value: string; share: number | null };

/** The best of all, for the length of the bars. */
const BEST = { damage: 170, blast: 320, roundsPerMinute: 1200, magazine: 71, metres: 360, armour: 1000 } as const;
const ALL_TANKS = TEAMS.flatMap((make) => TANK_KINDS.map((kind) => tankTraits({ kind, make })));
const ALL_PLANES = TEAMS.flatMap((make) => PLANE_KINDS.map((kind) => planeTraits({ kind, make })));
const BEST_TANK = {
  health: bestOf(ALL_TANKS, frontOf),
  speed: bestOf(ALL_TANKS, ({ speed }) => speed),
  turret: bestOf(ALL_TANKS, ({ turretRate }) => turretRate),
  againstTanks: bestOf(ALL_TANKS, ({ gun }) => (gun === null ? 0 : (ARSENAL[gun].blast?.armour.side ?? 0))),
};
const BEST_PLANE = {
  health: bestOf(ALL_PLANES, ({ health }) => health),
  speed: bestOf(ALL_PLANES, ({ speed }) => speed.fast),
  ticks: bestOf(ALL_PLANES, ({ flightTicks }) => flightTicks),
  agility: bestOf(ALL_PLANES, ({ agility }) => agility),
  firepower: bestOf(ALL_PLANES, firepowerOf),
};
const ALL_DEAD = Object.values(ZOMBIE_TRAITS);
const BEST_DEAD = {
  health: bestOf(ALL_DEAD, ({ health }) => health),
  speed: bestOf(ALL_DEAD, ({ speed }) => speed),
  force: bestOf(ALL_DEAD, ({ force }) => force),
} as const;

/** The longest reload that anything in the hands takes, and the widest spread that is still worth a bar. */
const WORST = { reloadSeconds: 6.5, spread: 0.05 } as const;
const KILOMETRES_PER_HOUR = 3.6;

export function weaponTraits(weapon: Weapon): Trait[] {
  const arm = ARSENAL[weapon];
  return (arm.isBlade ? bladeTraits(arm) : [...harm(arm), ...handling(arm)]).map(bounded);
}

/** What lies on the G key. */
export function equipmentTraits(weapon: ThrownWeapon): Trait[] {
  const { count, isRefilled } = UTILITIES[weapon];
  const { blast } = ARSENAL[weapon === Weapon.bouncingMine ? Weapon.mineBurst : weapon];
  const harmed: Trait[] =
    blast === null || blast.damage === 0
      ? []
      : [{ label: "Damage", value: `${blast.damage} within ${blast.metres} m`, share: blast.damage / BEST.blast }];
  return [
    ...harmed,
    plain("Carried", count === 1 ? "1" : String(count)),
    plain("Ammo box", isRefilled ? "Holds more of them" : "Has none of these"),
  ].map(bounded);
}

export function traitsOfVehicle(model: VehicleModel): Trait[] {
  return model.type === VehicleKind.tank ? traitsOfTank(model) : traitsOfPlane(model);
}

export function traitsOfTank(type: TankType): Trait[] {
  const traits = tankTraits(type);
  const { health, armour, roof, gun, speed, turretRate, replacementTicks } = traits;
  if (gun === null) {
    return traitsOfCar(traits);
  }
  const { blast, reloadTicks, isAutomatic, muzzleSpeed } = ARSENAL[gun];
  const side = blast?.armour.side ?? 0;
  const [front, rear] = [frontOf(traits), Math.round(health / armour.rear)];
  return [
    { label: "Armour", value: `${front} in front, ${rear} behind`, share: front / BEST_TANK.health },
    { label: "Speed", value: kilometresPerHour(speed), share: speed / BEST_TANK.speed },
    { label: "Turret", value: `${degrees(turretRate)}° a second`, share: turretRate / BEST_TANK.turret },
    {
      label: "Anti-tank",
      value: side === 0 ? "Nothing" : `${side} from the side`,
      share: side / BEST_TANK.againstTanks,
    },
    ...(roof > 1 ? [plain("Weak spot", `The open top: hits do ${roof} times as much`)] : []),
    plain("Gun", WEAPON_NAMES[gun]),
    plain("Shell", `${muzzleSpeed} m a second`),
    plain(
      isAutomatic ? "Fires" : "Reload",
      isAutomatic ? `${roundsPerMinute(ARSENAL[gun])} a minute` : seconds(reloadTicks),
    ),
    plain("Next one", `${replacementTicks / TICKS_PER_SECOND} s after a loss`),
  ];
}

/** A car has seats instead of armour. */
function traitsOfCar({ health, speed, machineGun, replacementTicks }: TankTraits): Trait[] {
  const { magazine, reloadTicks } = ARSENAL[machineGun];
  return [
    { label: "Health", value: String(health), share: health / BEST_TANK.health },
    { label: "Speed", value: kilometresPerHour(speed), share: Math.min(1, speed / BEST_TANK.speed) },
    plain("Armour", "None. Bullets go through it"),
    plain("Seats", "One drives, one fires"),
    plain("Gun", WEAPON_NAMES[machineGun]),
    plain("Belt", `${magazine} rounds, ${seconds(reloadTicks)} to load`),
    plain("Next one", `${replacementTicks / TICKS_PER_SECOND} s after a loss`),
  ];
}

export function traitsOfPlane(type: PlaneType): Trait[] {
  const traits = planeTraits(type);
  const { health, guns, bombs, speed, agility, flightTicks, replacementTicks } = traits;
  return [
    { label: "Health", value: String(health), share: health / BEST_PLANE.health },
    { label: "Top speed", value: kilometresPerHour(speed.fast), share: speed.fast / BEST_PLANE.speed },
    { label: "Turning", value: `${Math.round(agility * 100)}%`, share: agility / BEST_PLANE.agility },
    {
      label: "Firepower",
      value: `${Math.round(firepowerOf(traits))} a second`,
      share: firepowerOf(traits) / BEST_PLANE.firepower,
    },
    { label: "Fuel", value: `${flightTicks / TICKS_PER_SECOND} s`, share: flightTicks / BEST_PLANE.ticks },
    plain("Guns", `${WEAPON_NAMES[guns]}, ${roundsPerMinute(ARSENAL[guns])} a minute`),
    plain(
      "Bombs",
      bombs === null
        ? "None"
        : `${ARSENAL[bombs].magazine} × ${WEAPON_NAMES[bombs]}, again in ${seconds(ARSENAL[bombs].reloadTicks)}`,
    ),
    plain("Next one", `${replacementTicks / TICKS_PER_SECOND} s after a loss`),
  ];
}

/** What it takes to destroy a tank from the front, where its armour stops a share of every hit. */
function frontOf({ health, armour }: TankTraits): number {
  return Math.round(health / armour.front);
}

/** What the guns of an aircraft do to another one in a second. */
function firepowerOf({ guns }: PlaneTraits): number {
  const { planeDamage, ticksPerShot } = ARSENAL[guns];
  return (planeDamage * TICKS_PER_SECOND) / ticksPerShot;
}

function bestOf<Kind>(all: readonly Kind[], measure: (one: Kind) => number): number {
  return Math.max(...all.map(measure));
}

export function gunTraits(kind: GunKind): Trait[] {
  const { weapon, arc, reach } = GUN_TRAITS[kind];
  return [
    ...weaponTraits(weapon),
    plain("Turns", arc === null ? "All the way around" : `${degrees(arc)}° to each side`),
    plain("Raised", `Up to ${degrees(reach.up)}°`),
  ];
}

export function deadTraits(kind: ZombieKind): Trait[] {
  const { health, armour, speed, force } = ZOMBIE_TRAITS[kind];
  const traits = [
    { label: "Health", value: times(health), share: Math.sqrt(health / BEST_DEAD.health) },
    { label: "Speed", value: kilometresPerHour(speed), share: speed / BEST_DEAD.speed },
    { label: "Blow", value: times(force), share: force / BEST_DEAD.force },
  ];
  return armour === 0 ? traits : [...traits, plain("Armour", `Stops ${times(armour)} the common health`)];
}

function bladeTraits({ force, ticksPerShot }: Firearm): Trait[] {
  const damage = force?.damage ?? 0;
  return [
    { label: "Damage", value: String(damage), share: damage / BEST.damage },
    plain("Blows", `${(TICKS_PER_SECOND / ticksPerShot).toFixed(1)} a second`),
    plain("Magazine", "Never empty"),
  ];
}

function harm({ force, blast, pellets, pierces }: Firearm): Trait[] {
  if (blast !== null) {
    const { damage, metres, armour } = blast;
    return [
      { label: "Damage", value: `${damage} within ${metres} m`, share: damage / BEST.blast },
      ...againstTanks(armour),
    ];
  }
  const { damage, to } = force ?? { damage: 0, to: 0 };
  return [
    {
      label: "Damage",
      value: pellets === 1 ? String(damage) : `${pellets} × ${damage}`,
      share: Math.min(1, (damage * pellets) / BEST.damage),
    },
    { label: "Reach", value: `${to} m`, share: Math.sqrt(to / BEST.metres) },
    ...againstTanks(armourDamageOf({ blast, force })),
    ...(pierces === 0 ? [] : [plain("Goes through", pierces === 1 ? "1 person" : `${pierces} people`)]),
  ];
}

/** Nothing for what does not hurt a tank. */
function againstTanks({ front, rear }: ArmourDamage): Trait[] {
  return rear === 0 ? [] : [{ label: "Anti-tank", value: `${front} to ${rear}`, share: rear / BEST.armour }];
}

function handling(arm: Firearm): Trait[] {
  const { magazine, reloadTicks, spread, needsRest, spares } = arm;
  const rate = roundsPerMinute(arm);
  const traits: Trait[] = [
    { label: "Accuracy", value: `${accuracy(spread.aimed)}%`, share: accuracy(spread.aimed) / 100 },
    { label: "Magazine", value: String(magazine), share: Math.sqrt(magazine / BEST.magazine) },
    { label: "Reload", value: seconds(reloadTicks), share: 1 - reloadTicks / TICKS_PER_SECOND / WORST.reloadSeconds },
  ];
  // A single round is as fast as it is loaded.
  const fired: Trait[] =
    magazine === 1 ? [] : [{ label: "Rate of fire", value: `${rate} a minute`, share: rate / BEST.roundsPerMinute }];
  const load = `${magazine === 1 ? "round" : "magazine"}${spares === 1 ? "" : "s"}`;
  const carried = spares === null ? [] : [plain("Carried", `${spares} more ${load}`)];
  return [...fired, ...traits, ...carried, ...(needsRest ? [plain("Steady", "Only on one knee")] : [])];
}

function plain(label: string, value: string): Trait {
  return { label, value, share: null };
}

function bounded(trait: Trait): Trait {
  return trait.share === null ? trait : { ...trait, share: Math.min(1, Math.max(0, trait.share)) };
}

/** Of 100 for what always goes where it points. */
function accuracy(spread: number): number {
  return Math.round((1 - Math.sqrt(spread / WORST.spread)) * 100);
}

function roundsPerMinute({ ticksPerShot }: Firearm): number {
  return Math.round((TICKS_PER_SECOND * 60) / ticksPerShot);
}

function seconds(ticks: number): string {
  return `${(ticks / TICKS_PER_SECOND).toFixed(1)} s`;
}

function kilometresPerHour(speed: number): string {
  return `${Math.round(speed * KILOMETRES_PER_HOUR)} km/h`;
}

function degrees(radians: number): number {
  return Math.round((radians * 180) / Math.PI);
}

function times(share: number): string {
  return `${share}×`;
}
