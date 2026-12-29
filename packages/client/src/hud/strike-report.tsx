import type { StrikeNews } from "@rookmarch/shared/protocol/server-message";
import type { ArmourSide } from "@rookmarch/shared/vehicles/armour";
import { VehicleKind } from "@rookmarch/shared/vehicles/seats";
import { TankFault } from "@rookmarch/shared/vehicles/tank-faults";
import { TankOrgan } from "@rookmarch/shared/vehicles/tank-insides";
import { tankTraits } from "@rookmarch/shared/vehicles/tank-traits";
import type { JSX } from "preact";

import { vehicleName } from "./vehicle-names.ts";

/** What the crew says of what no longer works. */
export const FAULT_NAMES: Readonly<Record<TankFault, string>> = {
  [TankFault.engine]: "Engine hit",
  [TankFault.tracks]: "Track off",
  [TankFault.gun]: "Gun jammed",
  [TankFault.turret]: "Turret stuck",
  [TankFault.crew]: "Loader hurt",
};

const ORGAN_NAMES: Readonly<Record<TankOrgan, string>> = {
  [TankOrgan.engine]: "Engine",
  [TankOrgan.leftTrack]: "Track",
  [TankOrgan.rightTrack]: "Track",
  [TankOrgan.ammunition]: "Ammunition",
  [TankOrgan.gun]: "Gun",
  [TankOrgan.turret]: "Turret ring",
  [TankOrgan.crew]: "Crew",
};
const SIDE_NAMES: Readonly<Record<ArmourSide, string>> = { front: "Front", side: "Side", rear: "Rear", top: "Top" };

/** What a shot of the player has done to a tank. The picture of it is drawn into the gap in the middle. */
export function StrikeReport({ strike }: { strike: StrikeNews }): JSX.Element {
  const { tank, side, damage, health, isGlancing, organs } = strike;
  const full = tankTraits(tank).health;
  const names = new Set(organs.map((organ) => ORGAN_NAMES[organ]));
  return (
    <div class={isGlancing ? "strike glancing" : "strike"} role="status">
      <p class="strike-head">
        <span>{vehicleName({ type: VehicleKind.tank, ...tank })}</span>
        <strong>{verdictOf(strike)}</strong>
      </p>
      <p class="strike-foot">
        <span class="bar" style={{ "--before": Math.min(1, (health + damage) / full), "--left": health / full }} />
        <span>
          {SIDE_NAMES[side]} −{damage}
        </span>
        <span class="organs">{Array.from(names).join(" · ")}</span>
      </p>
    </div>
  );
}

function verdictOf({ health, isGlancing, organs }: StrikeNews): string {
  if (isGlancing) {
    return "Glanced off";
  }
  if (organs.includes(TankOrgan.ammunition)) {
    return "Ammunition hit";
  }
  return health === 0 ? "Destroyed" : "Penetrated";
}
