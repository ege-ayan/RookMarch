import { ARSENAL, type Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Firearm } from "@rookmarch/shared/combat/firearm";
import { ZOMBIE_TRAITS, type ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { GUN_TRAITS, type GunKind } from "@rookmarch/shared/vehicles/fixed-gun";
import { PLANE_TRAITS, type PlaneKind } from "@rookmarch/shared/vehicles/plane-kinds";
import { TANK_TRAITS, type TankKind } from "@rookmarch/shared/vehicles/tank-kinds";

import { WEAPON_NAMES } from "../hud/weapon-names.ts";

/** One thing worth comparing. `share` is how it does next to the best of its kind, null for what is no contest. */
export type Trait = { label: string; value: string; share: number | null };

/** The best of all, for the length of the bars. */
const BEST = { damage: 135, roundsPerMinute: 1200, magazine: 71, metres: 360, armour: 700 } as const;
const BEST_TANK = { health: 1600, speed: 9.6, turret: 2, armour: 540 } as const;
const BEST_PLANE = { health: 520, speed: 72, seconds: 220, agility: 1.05 } as const;
const BEST_DEAD = { health: 16, speed: 6, force: 2.4 } as const;

/** The longest reload that anything in the hands takes, and the widest spread that is still worth a bar. */
const WORST = { reloadSeconds: 6.5, spread: 0.05 } as const;
const KILOMETRES_PER_HOUR = 3.6;

export function weaponTraits(weapon: Weapon): Trait[] {
  const arm = ARSENAL[weapon];
  return (arm.isBlade ? bladeTraits(arm) : [...harm(arm), ...handling(arm)]).map(bounded);
}

export function tankTraits(kind: TankKind): Trait[] {
  const { health, gun, speed, turretRate } = TANK_TRAITS[kind];
  const { blast, reloadTicks, isAutomatic } = ARSENAL[gun];
  const side = blast?.armour.side ?? 0;
  return [
    { label: "Armour", value: String(health), share: health / BEST_TANK.health },
    { label: "Speed", value: kilometresPerHour(speed), share: speed / BEST_TANK.speed },
    { label: "Turret", value: `${degrees(turretRate)}° a second`, share: turretRate / BEST_TANK.turret },
    { label: "Against tanks", value: side === 0 ? "Nothing" : `${side} from the side`, share: side / BEST_TANK.armour },
    plain("Gun", WEAPON_NAMES[gun]),
    plain(
      isAutomatic ? "Fires" : "Reload",
      isAutomatic ? `${roundsPerMinute(ARSENAL[gun])} a minute` : seconds(reloadTicks),
    ),
    plain("Crew", "Driver and gunner"),
  ];
}

export function planeTraits(kind: PlaneKind): Trait[] {
  const { health, guns, bombs, speed, agility, flightTicks } = PLANE_TRAITS[kind];
  const fuel = flightTicks / TICKS_PER_SECOND;
  return [
    { label: "Health", value: String(health), share: health / BEST_PLANE.health },
    { label: "Top speed", value: kilometresPerHour(speed.fast), share: speed.fast / BEST_PLANE.speed },
    { label: "Fuel", value: `${fuel} s`, share: fuel / BEST_PLANE.seconds },
    { label: "Turning", value: `${Math.round(agility * 100)}%`, share: agility / BEST_PLANE.agility },
    plain("Guns", `${WEAPON_NAMES[guns]}, ${roundsPerMinute(ARSENAL[guns])} a minute`),
    plain(
      "Bombs",
      bombs === null ? "None" : `${ARSENAL[bombs].magazine}, ready again in ${seconds(ARSENAL[bombs].reloadTicks)}`,
    ),
  ];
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

function harm({ force, blast, pellets }: Firearm): Trait[] {
  if (blast !== null) {
    const { damage, metres, armour } = blast;
    return [
      { label: "Damage", value: `${damage} within ${metres} m`, share: damage / BEST.damage },
      { label: "Against tanks", value: `${armour.front} to ${armour.rear}`, share: armour.rear / BEST.armour },
    ];
  }
  const { damage, to } = force ?? { damage: 0, to: 0 };
  return [
    {
      label: "Damage",
      value: pellets === 1 ? String(damage) : `${pellets} × ${damage}`,
      share: (damage * pellets) / BEST.damage,
    },
    { label: "Reach", value: `${to} m`, share: Math.sqrt(to / BEST.metres) },
  ];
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
  const carried =
    spares === null ? [] : [plain("Carried", `${spares} more ${magazine === 1 ? "rockets" : "magazines"}`)];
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
