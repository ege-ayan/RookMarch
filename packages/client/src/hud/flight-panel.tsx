import type { JSX } from "preact";

import { clock } from "./clock.ts";
import { Dial } from "./dial.tsx";
import { type HudFlight, LOW_FUEL_SECONDS } from "./hud-state.ts";

/** Scales that begin at the lower left and go round to the lower right. */
const ROUND = { from: -135, to: 135 } as const;
const FUEL_SWEEP = { from: -70, to: 70 } as const;

/** No aircraft dives faster than this, in kilometres per hour, and none climbs higher, in metres. */
const TOP = { speed: 320, altitude: 120 } as const;
const SPEEDS = ["0", "80", "160", "240", "320"] as const;
const HEIGHTS = ["0", "30", "60", "90", "120"] as const;
/** Lower than this a pilot had better look where they are going, in metres. */
const LOW_METRES = 15;
/** A bomb that hangs nose down: fins, then its body. */
const BOMB = "M1 0 H9 V5 L6.5 8 Q9 10 9 14 Q9 19 5 22 Q1 19 1 14 Q1 10 3.5 8 L1 5 Z";

/** The instruments of an aircraft, down on the left. */
export function FlightPanel({ flight }: { flight: HudFlight }): JSX.Element {
  const { speed, altitude, fuel, fullTanks, bombs } = flight;
  const isShort = fuel < LOW_FUEL_SECONDS;
  return (
    <div class="instruments">
      <Dial
        {...{ name: "Speed", className: "speed", sweep: ROUND, figures: SPEEDS, between: 4, danger: null }}
        share={speed / TOP.speed}
      >
        {speed} <small>km/h</small>
      </Dial>
      <Dial
        {...{ name: "Altitude", className: "altitude", sweep: ROUND, figures: HEIGHTS, between: 3 }}
        danger={[0, LOW_METRES / TOP.altitude]}
        share={altitude / TOP.altitude}
      >
        {altitude} <small>m</small>
      </Dial>
      <div class="supplies">
        <Dial
          {...{ name: "Fuel", className: isShort ? "fuel low" : "fuel", sweep: FUEL_SWEEP, figures: ["E", "½", "F"] }}
          between={2}
          danger={[0, LOW_FUEL_SECONDS / fullTanks]}
          share={fuel / fullTanks}
        >
          {clock(fuel)}
        </Dial>
        {bombs !== null && <BombRack bombs={bombs} />}
      </div>
    </div>
  );
}

/** One picture for each bomb. Those that are gone are only a shadow until the rack is full again. */
function BombRack({
  bombs: { rounds, magazine, isReloading },
}: {
  bombs: NonNullable<HudFlight["bombs"]>;
}): JSX.Element {
  return (
    <output class={isReloading ? "bombs loading" : "bombs"} aria-label="Bombs">
      {Array.from({ length: magazine }, (_, index) => (
        <svg
          key={index}
          class={index < rounds && !isReloading ? "bomb" : "bomb gone"}
          viewBox="0 0 10 22"
          aria-hidden="true"
        >
          <path d={BOMB} />
        </svg>
      ))}
      <span class="reading">{isReloading ? "Loading" : `${rounds}/${magazine}`}</span>
    </output>
  );
}
