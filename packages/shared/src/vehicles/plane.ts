import { ARSENAL } from "../combat/arsenal.ts";
import { type FirearmState, loaded, NO_FIREARM, type Trigger } from "../combat/firearm.ts";
import type { Position } from "../movement/collision.ts";
import type { PlayerInput } from "../movement/player.ts";
import { Team } from "../team.ts";
import type { Attitude } from "./attitude.ts";
import { ALL_SOUND, OIL_TICKS, type PlaneFaults } from "./plane-faults.ts";
import { PlaneKind, type PlaneType } from "./plane-kinds.ts";
import { planeTraits } from "./plane-traits.ts";

/** An aircraft comes into the battle in the air, this far above its airfield. */
const LAUNCH_METRES = 46;

/** Everything about an aircraft that carries over from one tick to the next, but for its pilot and health. */
export type PlaneState = Attitude &
  PlaneType & {
    /** Its middle. */
    place: Position;
    /** Metres per second, the way that it points. */
    speed: number;
    /** Radians per second, to the left. */
    turn: number;
    /** Radians per second, upwards. */
    climb: number;
    /** Radians per second that it rolls, to the left. */
    spin: number;
    guns: FirearmState;
    /** Stays empty in an aircraft without any. */
    bombs: FirearmState;
    /** Ticks that it can still fly under power. */
    fuel: number;
    faults: PlaneFaults;
    /** Ticks that the engine still runs once it has been hit. */
    oil: number;
    /** It was shot down: it obeys nobody any more, and falls. */
    isLost: boolean;
  };

/** What a pilot asks for in one tick. Without an `aim` nobody holds the stick, and the aircraft falls. */
export type PlaneOrders = {
  /** 1 is faster, -1 slower. */
  throttle: number;
  /** 1 rolls to the right, -1 to the left. At 0 the wings lean into the turn by themselves. */
  roll: number;
  aim: Pick<PlayerInput, "yaw" | "pitch"> | null;
  guns: Trigger;
  bombs: Trigger;
};

const NO_TRIGGER: Trigger = { fire: false, reload: false };

/** What happens to an aircraft without a pilot. */
export const NO_PILOT: PlaneOrders = { throttle: 0, roll: 0, aim: null, guns: NO_TRIGGER, bombs: NO_TRIGGER };

/** Keeps flying the way it does. */
export function straightOn({ yaw }: PlaneState): PlaneOrders {
  return { ...NO_PILOT, aim: { yaw, pitch: 0 } };
}

const MUSTANG: PlaneType = { kind: PlaneKind.fighter, make: Team.allies };

/** An aircraft that has just come, over an airfield there. */
export function launchedPlane([x, y, z]: Position, yaw: number, { kind, make }: PlaneType = MUSTANG): PlaneState {
  const { guns, bombs, flightTicks, speed } = planeTraits({ kind, make });
  return {
    kind,
    make,
    place: [x, Math.fround(y + LAUNCH_METRES), z],
    yaw: Math.fround(yaw),
    pitch: 0,
    roll: 0,
    speed: speed.cruise,
    turn: 0,
    climb: 0,
    spin: 0,
    guns: loaded(ARSENAL[guns]),
    bombs: bombs === null ? NO_FIREARM : loaded(ARSENAL[bombs]),
    fuel: flightTicks,
    faults: ALL_SOUND,
    oil: OIL_TICKS,
    isLost: false,
  };
}
