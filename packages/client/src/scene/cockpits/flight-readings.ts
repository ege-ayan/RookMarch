import type { PlaneState } from "@rookmarch/shared/vehicles/plane";
import { OIL_TICKS, powerShare } from "@rookmarch/shared/vehicles/plane-faults";
import type { PlaneType } from "@rookmarch/shared/vehicles/plane-kinds";
import { planeTraits } from "@rookmarch/shared/vehicles/plane-traits";
import { MathUtils } from "three";

import { Dial } from "./cockpit-plans.ts";

/** What the instruments of an aircraft tell its pilot. */
export type Flight = PlaneType &
  Pick<
    PlaneState,
    "place" | "yaw" | "pitch" | "roll" | "speed" | "turn" | "climb" | "fuel" | "oil" | "faults" | "isLost"
  > & {
    id: number;
    health: number;
    /** 1 is faster, -1 slower. */
    throttle: number;
    /** 1 rolls to the right, -1 to the left. */
    rolls: number;
    /** How many bombs could be dropped now. */
    bombsReady: number;
  };

const KILOMETRES_PER_HOUR = 3.6;
/** About where the ground of every map lies, in metres. */
const GROUND_METRES = 20;
const FULL_TURN = Math.PI * 2;

/** What makes the needle of each instrument go all the way round its scale. */
const FULL_SCALE = {
  kilometresPerHour: 350,
  /** One turn of the long hand. The short one takes ten of them. */
  metres: 100,
  climbMetresPerSecond: 60,
  turnPerSecond: 1.4,
} as const;

/** Where the engine turns at full throttle, by itself, and throttled down, as shares of the scale. */
const REVOLUTIONS = { slow: 0.46, cruise: 0.7, fast: 0.93 } as const;
const BOOST = { slow: 0.24, cruise: 0.55, fast: 0.88 } as const;

/** Where every needle points, from 0 to 1 on its scale. What tells an angle tells it in turns, to the left. */
export function readingsOf(flight: Flight): Record<Dial, number> {
  const { place, yaw, pitch, speed, turn, fuel, oil, throttle, bombsReady } = flight;
  const traits = planeTraits(flight);
  const altitude = Math.max(0, place[1] - GROUND_METRES);
  const power = powerShare(flight);
  return {
    [Dial.airspeed]: MathUtils.clamp((speed * KILOMETRES_PER_HOUR) / FULL_SCALE.kilometresPerHour, 0, 1),
    [Dial.altimeter]: altitude / FULL_SCALE.metres,
    [Dial.horizon]: pitch / FULL_TURN,
    [Dial.compass]: yaw / FULL_TURN,
    [Dial.climb]: aroundMiddle((speed * Math.sin(pitch)) / FULL_SCALE.climbMetresPerSecond),
    [Dial.turn]: aroundMiddle(-turn / FULL_SCALE.turnPerSecond),
    [Dial.revolutions]: MathUtils.lerp(0.12, leverOn(REVOLUTIONS, throttle), power),
    [Dial.boost]: MathUtils.lerp(0.02, leverOn(BOOST, throttle), power),
    [Dial.fuel]: fuel / traits.flightTicks,
    // An engine that has been hit loses its oil and runs hot.
    [Dial.oil]: 0.42 + 0.52 * (1 - oil / OIL_TICKS),
    [Dial.bombs]: bombsReady,
  };
}

function leverOn(
  { slow, cruise, fast }: Readonly<Record<"slow" | "cruise" | "fast", number>>,
  throttle: number,
): number {
  return throttle < 0 ? MathUtils.lerp(cruise, slow, -throttle) : MathUtils.lerp(cruise, fast, throttle);
}

function aroundMiddle(share: number): number {
  return 0.5 + MathUtils.clamp(share, -1, 1) / 2;
}
