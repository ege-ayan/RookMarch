import type { JSX } from "preact";

import { Dial } from "./dial.tsx";
import type { HudDrive } from "./hud-state.ts";

const ROUND = { from: -135, to: 135 } as const;

/** Tanks crawl next to cars, so each has a scale that its needle makes use of, in kilometres per hour. */
const SCALES = {
  tank: { top: 50, figures: ["0", "10", "20", "30", "40", "50"] },
  car: { top: 80, figures: ["0", "20", "40", "60", "80"] },
} as const;

/** The hull of a tank from above, with its front up, and the turret around the middle of the dial. */
const HULL = "M-15 -24 L-11 -29 H11 L15 -24 V25 H-15 Z";
const TRACKS = "M-21 -27 H-15 V28 H-21 Z M15 -27 H21 V28 H15 Z";
const TURRET = "M-9 -9 L-5 -13 H5 L9 -9 V8 L5 12 H-5 L-9 8 Z M-1.8 -13 V-40 H1.8 V-13 Z";

/** The instruments of whoever drives, down on the left. */
export function DrivePanel({ drive: { speed, turret } }: { drive: HudDrive }): JSX.Element {
  const { top, figures } = turret === null ? SCALES.car : SCALES.tank;
  return (
    <div class="instruments">
      <Dial
        {...{ name: "Speed", className: "speed", sweep: ROUND, figures, between: 2, danger: null }}
        share={speed / top}
      >
        {speed} <small>km/h</small>
      </Dial>
      {turret !== null && <TurretDial degrees={turret} />}
    </div>
  );
}

/** Where the turret points next to the hull, which nobody feels who only looks along the gun. */
function TurretDial({ degrees }: { degrees: number }): JSX.Element {
  return (
    <div class="dial turret" role="img" aria-label={`Turret ${degrees}°`}>
      <svg viewBox="-50 -50 100 100" aria-hidden="true">
        <circle class="rim" r="48" />
        <circle class="face" r="45" />
        {[0, 90, 180, 270].map((turn) => (
          <path key={turn} class="mark large" d="M0 -37 V-43" transform={`rotate(${turn})`} />
        ))}
        <path class="tracks" d={TRACKS} />
        <path class="hull" d={HULL} />
        <path class="gun" d={TURRET} transform={`rotate(${degrees})`} />
      </svg>
    </div>
  );
}
