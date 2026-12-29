import { CATALOGUE, type Entry, SectionId } from "@rookmarch/client/armoury/catalogue";
import { ExhibitType } from "@rookmarch/client/armoury/exhibit";
import { ARSENAL, type Weapon } from "@rookmarch/shared/combat/arsenal";
import { type ArmourDamage, armourDamageOf } from "@rookmarch/shared/combat/firearm";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { type PlaneTraits, planeTraits } from "@rookmarch/shared/vehicles/plane-traits";
import { type TankTraits, tankTraits } from "@rookmarch/shared/vehicles/tank-traits";

import { type Html, html } from "../html.ts";
import { counted, entryOf, link, table } from "../pieces.ts";

const KILOMETRES_PER_HOUR = 3.6;

/** Everything with plates. Cars have none. */
const { tanks } = CATALOGUE;
export const ARMOURED: readonly Entry[] = tanks.filter((entry) => !tankOf(entry).isSoft);
const CARS = tanks.filter((entry) => tankOf(entry).isSoft);

/** What people fire at tanks: two that are carried, and the guns of three nations. */
const TANK_KILLERS = [
  ["Rocket", SectionId.weapons, "bazooka"],
  ["PTRS-41", SectionId.weapons, "ptrs-41"],
  ["Sherman", SectionId.tanks, "sherman"],
  ["Tiger", SectionId.tanks, "tiger"],
  ["IS-2", SectionId.tanks, "is-2"],
] as const;

/** How many hits of each weapon every tank takes. */
export function armour(): Html {
  return html`<div class="aside">
      <h3>Hits to stop one, from the front and from behind</h3>
      ${table(
        ["Tank", ...TANK_KILLERS.map(([name]) => name)],
        ARMOURED.map((entry) => [
          link(SectionId.tanks, entry),
          ...TANK_KILLERS.map(([, section, id]) => {
            const { front, rear } = hitsToStop(entry, weaponIn(entryOf(section, id)));
            return `${front} or ${rear}`;
          }),
        ]),
      )}
      <p>Fewer will do if one of them finds the ammunition, and more if they come in flat and glance off. Ordinary bullets do nothing to a tank. The bomb of a Stuka does everything. The ${counted(CARS.length)} light vehicles are not in the table, as anything at all stops those.</p>
    </div>`;
}

/** How the tanks compare. */
export function ground(): Html {
  return html`<div class="aside">
      <h3>On the ground</h3>
      ${table(
        ["Tank", "Speed, km/h", "Turret, degrees a second", "Reload, s", "To a tank's side", "The next one after, s"],
        tanks.map((entry) => {
          const { speed, turretRate, gun, replacementTicks } = tankOf(entry);
          const { reloadTicks, blast } = gun === null ? { reloadTicks: null, blast: null } : ARSENAL[gun];
          return [
            link(SectionId.tanks, entry),
            Math.round(speed * KILOMETRES_PER_HOUR),
            reloadTicks === null ? "-" : Math.round((turretRate * 180) / Math.PI),
            reloadTicks === null ? "-" : (reloadTicks / TICKS_PER_SECOND).toFixed(1),
            blast?.armour.side ?? "-",
            replacementTicks / TICKS_PER_SECOND,
          ];
        }),
      )}
    </div>`;
}

/** How the aircraft compare. */
export function sky(): Html {
  return html`<div class="aside">
      <h3>In the air</h3>
      ${table(
        ["Aircraft", "Full speed, km/h", "In a dive, km/h", "Turning, %", "Minutes of fuel", "Bombs"],
        CATALOGUE.aircraft.map((entry) => {
          const { speed, limits, agility, flightTicks, bombs } = planeOf(entry);
          return [
            link(SectionId.aircraft, entry),
            Math.round(speed.fast * KILOMETRES_PER_HOUR),
            Math.round(limits.most * KILOMETRES_PER_HOUR),
            Math.round(agility * 100),
            (flightTicks / TICKS_PER_SECOND / 60).toFixed(1),
            bombs === null ? "None" : ARSENAL[bombs].magazine,
          ];
        }),
      )}
    </div>`;
}

/** How many hits of a weapon a tank takes from each side. */
export function hitsToStop(entry: Entry, weapon: Weapon): ArmourDamage {
  const { health, armour: plates } = tankOf(entry);
  const { front, side, rear } = armourDamageOf(ARSENAL[weapon]);
  return {
    front: Math.ceil(health / (front * plates.front)),
    side: Math.ceil(health / (side * plates.side)),
    rear: Math.ceil(health / (rear * plates.rear)),
  };
}

function weaponIn(entry: Entry): Weapon {
  const weapon = entry.exhibit.type === ExhibitType.weapon ? entry.exhibit.weapon : tankOf(entry).gun;
  if (weapon === null) {
    throw new Error(`${entry.name} has nothing to fire at a tank.`);
  }
  return weapon;
}

function tankOf({ name, exhibit }: Entry): TankTraits {
  if (exhibit.type !== ExhibitType.tank) {
    throw new Error(`${name} is no tank.`);
  }
  return tankTraits(exhibit);
}

function planeOf({ name, exhibit }: Entry): PlaneTraits {
  if (exhibit.type !== ExhibitType.plane) {
    throw new Error(`${name} is no aircraft.`);
  }
  return planeTraits(exhibit);
}
