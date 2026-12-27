import { CATALOGUE, SectionId } from "@rookmarch/client/armoury/catalogue";
import { type Exhibit, ExhibitType } from "@rookmarch/client/armoury/exhibit";
import { ARSENAL, Weapon } from "@rookmarch/shared/combat/arsenal";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { PLANE_TRAITS } from "@rookmarch/shared/vehicles/plane-kinds";
import { TANK_KINDS, TANK_TRAITS, type TankKind } from "@rookmarch/shared/vehicles/tank-kinds";

import { type Html, html } from "../html.ts";
import { link, table } from "../pieces.ts";

const KILOMETRES_PER_HOUR = 3.6;

const TANK_KILLERS = [
  ["Bazooka or Panzerschreck", Weapon.bazooka],
  ["PTRS-41", Weapon.ptrs],
  ["Medium tank", Weapon.cannon],
  ["Heavy tank or heavy gun", Weapon.heavyCannon],
] as const;

/** How many hits each weapon needs for each tank. */
export function armour(): Html {
  const heads = TANK_KINDS.map((kind) => CATALOGUE.tanks.find((entry) => isTank(entry.exhibit, kind))?.role ?? "");
  return html`<div class="aside">
      <h3>Hits to stop one, from the front and from behind</h3>
      ${table(
        ["Hit by", ...heads],
        TANK_KILLERS.map(([name, weapon]) => {
          const { front, rear } = ARSENAL[weapon].blast?.armour ?? { front: 0, rear: 0 };
          return [
            name,
            ...TANK_KINDS.map((kind) => {
              const { health } = TANK_TRAITS[kind];
              return `${Math.ceil(health / front)} or ${Math.ceil(health / rear)}`;
            }),
          ];
        }),
      )}
      <p>Bullets do nothing to a tank. A dive bomber's one bomb does everything.</p>
    </div>`;
}

/** How the aircraft compare. */
export function sky(): Html {
  return html`<div class="aside">
      <h3>In the air</h3>
      ${table(
        ["Aircraft", "Slowest, km/h", "In a dive, km/h", "Minutes of fuel", "Bombs"],
        CATALOGUE.aircraft.map((entry) => {
          const { limits, flightTicks, bombs } = planeTraits(entry.exhibit);
          return [
            link(SectionId.aircraft, entry),
            Math.round(limits.least * KILOMETRES_PER_HOUR),
            Math.round(limits.most * KILOMETRES_PER_HOUR),
            (flightTicks / TICKS_PER_SECOND / 60).toFixed(1),
            bombs === null ? "None" : ARSENAL[bombs].magazine,
          ];
        }),
      )}
    </div>`;
}

function isTank(exhibit: Exhibit, kind: TankKind): boolean {
  return exhibit.type === ExhibitType.tank && exhibit.kind === kind;
}

function planeTraits(exhibit: Exhibit): (typeof PLANE_TRAITS)[keyof typeof PLANE_TRAITS] {
  if (exhibit.type !== ExhibitType.plane) {
    throw new Error("Only aircraft have the traits of one.");
  }
  return PLANE_TRAITS[exhibit.kind];
}
