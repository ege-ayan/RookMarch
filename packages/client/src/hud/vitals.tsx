import "./vitals.css";

import { ARSENAL } from "@rookmarch/shared/combat/arsenal";
import type { JSX } from "preact";

import { Action } from "../controls/key-bindings.ts";
import { useKeyNames } from "../controls/key-names.ts";
import { Icon } from "../icons/icon.tsx";
import { vehicleOutline } from "../icons/vehicle-outlines.ts";
import { weaponOutline } from "../icons/weapon-outlines.ts";
import { DrivePanel } from "./drive-panel.tsx";
import { FIND_ICONS } from "./find-icons.ts";
import { FlightPanel } from "./flight-panel.tsx";
import type { HudGear, HudState, HudVehicle, HudWeapon } from "./hud-state.ts";
import { planeFaultText } from "./plane-fault-text.ts";
import { polishedName } from "./polished-names.ts";
import type { HudStand } from "./stand-hud-state.ts";
import { FAULT_NAMES } from "./strike-report.tsx";
import { vehicleName } from "./vehicle-names.ts";
import { WEAPON_NAMES } from "./weapon-names.ts";

/** With no more health than this, one more hit may be the last. */
const LOW_HEALTH = 35;

/** What the player has to live and to fight with, in the two lower corners. */
export function Vitals({ state }: { state: HudState }): JSX.Element {
  const { health, fullHealth, weapon, gear, vehicle, flight, night, stand } = state;
  // Whoever is about to build something has put their weapon away.
  const isBuilding = (stand?.tools?.inHand ?? null) !== null;
  return (
    <>
      <div class="own-body">
        <Faults signs={signsOf(state)} />
        {/* A cockpit has instruments of its own. */}
        {flight !== null && !flight.isInCockpit && <FlightPanel flight={flight} />}
        {vehicle !== null && vehicle.drive !== null && <DrivePanel drive={vehicle.drive} />}
        {vehicle !== null && vehicle.condition !== null && <VehicleHealth {...vehicle.condition} />}
        {gear !== null && gear.breath !== null && <Breath share={gear.breath} />}
        {stand !== null && stand.finds.length > 0 && <Finds finds={stand.finds} />}
        <Health health={health} full={fullHealth} />
      </div>
      <div class="own-arms">
        {gear?.isBraced === true && <span class="braced">Steadied by sandbags</span>}
        {gear !== null && gear.plates > 0 && <output aria-label="Plates">Plates {gear.plates}</output>}
        {weapon !== null && !isBuilding && <Held weapon={weapon} polish={night?.polish ?? 0} />}
        {gear !== null && <Slots gear={gear} isBuilding={isBuilding} />}
      </div>
    </>
  );
}

/** What is broken in the player's vehicle, in the words of its crew. */
function signsOf({ vehicle, flight }: Pick<HudState, "vehicle" | "flight">): string[] {
  return [
    ...(vehicle?.faults ?? []).map(({ fault, seconds }) => `${FAULT_NAMES[fault]} ${seconds}`),
    ...(flight?.faults ?? []).map(({ fault, seconds }) => planeFaultText(fault, seconds)),
  ];
}

function Faults({ signs }: { signs: readonly string[] }): JSX.Element | null {
  return signs.length === 0 ? null : (
    <ul class="faults" aria-label="Broken">
      {signs.map((sign) => (
        <li key={sign}>{sign}</li>
      ))}
    </ul>
  );
}

function Finds({ finds }: Pick<HudStand, "finds">): JSX.Element {
  return (
    <ul class="finds" aria-label="What you have found">
      {finds.map(({ find, name }) => (
        <li key={find}>
          <Icon outline={FIND_ICONS[find]} name={name} />
        </li>
      ))}
    </ul>
  );
}

function Health({ health, full }: { health: number; full: number }): JSX.Element {
  return (
    <div class={health <= LOW_HEALTH ? "health low" : "health"}>
      <output aria-label="Health">{health}</output>
      <span class="bar" aria-hidden="true">
        <i style={{ width: `${(health / full) * 100}%` }} />
      </span>
    </div>
  );
}

function VehicleHealth({ model, health, full }: NonNullable<HudVehicle["condition"]>): JSX.Element {
  const share = health / full;
  return (
    <output class={share <= 0.4 ? "gauge low" : "gauge"} aria-label="Vehicle">
      <span class="share" style={{ width: `${share * 100}%` }} />
      <span class="amount">
        <Icon outline={vehicleOutline(model)} name="" /> {vehicleName(model)} {health}
      </span>
    </output>
  );
}

/** How long the player can still stay under water. */
function Breath({ share }: { share: number }): JSX.Element {
  return (
    <output class={share < 0.3 ? "gauge breath low" : "gauge breath"} aria-label="Breath">
      <span class="share" style={{ width: `${share * 100}%` }} />
      <span class="amount">Breath</span>
    </output>
  );
}

/** What the trigger fires. */
function Held({ weapon, polish }: { weapon: HudWeapon; polish: number }): JSX.Element {
  return (
    <div class="held-weapon">
      <span class={`polish-${polish}`}>{polishedName(weapon.weapon, polish)}</span>
      <Rounds weapon={weapon} />
    </div>
  );
}

/** A blade has no rounds. What cannot be loaded for ever tells how many are left. */
function Rounds({ weapon }: { weapon: HudWeapon }): JSX.Element | null {
  const { rounds, magazine, isReloading, reserve } = weapon;
  if (ARSENAL[weapon.weapon].isBlade) {
    return null;
  }
  if (isReloading) {
    return (
      <output class="rounds loading" aria-label="Rounds">
        Reloading
      </output>
    );
  }
  const isLow = rounds <= magazine / 4 || (rounds === 0 && reserve === 0);
  return (
    <output class={isLow ? "rounds low" : "rounds"} aria-label="Rounds">
      {rounds}
      <small>/{reserve ?? magazine}</small>
    </output>
  );
}

/** Everything that the player carries, each with the key for it. */
function Slots({ gear: { slots, utility }, isBuilding }: { gear: HudGear; isBuilding: boolean }): JSX.Element {
  const key = useKeyNames();
  return (
    <ul class="slots" aria-label="What you carry">
      {slots.map(({ key: number, weapon, isHeld }) => (
        <li key={number} class={isHeld && !isBuilding ? "in-hand" : undefined}>
          <Icon outline={weaponOutline(weapon)} name={WEAPON_NAMES[weapon]} />
          <small>{number}</small>
        </li>
      ))}
      {utility !== null && (
        <li class={utility.left === 0 ? "none" : undefined}>
          <Icon outline={weaponOutline(utility.weapon)} name="" />
          <output aria-label={WEAPON_NAMES[utility.weapon]}>{`${key(Action.utility)} ×${utility.left}`}</output>
        </li>
      )}
    </ul>
  );
}
