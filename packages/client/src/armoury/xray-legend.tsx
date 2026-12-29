import type { TankType } from "@rookmarch/shared/vehicles/tank-kinds";
import type { JSX } from "preact";

import { INSIDES, platesOf, XRAY_MEASURE } from "./xray.ts";

/** What the colours of a tank mean that is looked through. */
export function XrayLegend({ tank }: { tank: TankType }): JSX.Element {
  return (
    <div class="xray-legend">
      <p>{XRAY_MEASURE}</p>
      <ul class="plates">
        {platesOf(tank).map(({ side, name, hits, color }) => (
          <li key={side} style={{ "--color": color }}>
            {name} <strong>{hits}</strong>
          </li>
        ))}
      </ul>
      <ul>
        {INSIDES.map(({ name, text, color }) => (
          <li key={name} style={{ "--color": color }}>
            {name} <small>{text}</small>
          </li>
        ))}
      </ul>
    </div>
  );
}
