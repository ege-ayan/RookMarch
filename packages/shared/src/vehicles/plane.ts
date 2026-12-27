import { ARSENAL } from "../combat/arsenal.ts";
import { type FirearmState, loaded, NO_FIREARM, type Trigger } from "../combat/firearm.ts";
import type { Position } from "../movement/collision.ts";
import type { PlayerInput } from "../movement/player.ts";
import type { Attitude } from "./attitude.ts";
import { PLANE_TRAITS, PlaneKind } from "./plane-kinds.ts";

/** How far the middle of an aircraft on the ground is above it, in metres. */
export const PARKED_HEIGHT = 1.3;
/** Whoever gets in begins in the air, this far above where the aircraft stood. */
const LAUNCH_METRES = 45;

/** Everything about an aircraft that carries over from one tick to the next, but for its pilot and health. */
export type PlaneState = Attitude & {
  kind: PlaneKind;
  /** Its middle. */
  place: Position;
  /** Metres per second, the way that it points. */
  speed: number;
  /** Radians per second, to the left. */
  turn: number;
  /** Radians per second, upwards. */
  climb: number;
  guns: FirearmState;
  /** Stays empty in an aircraft without any. */
  bombs: FirearmState;
  /** Ticks that it can still fly under power. */
  fuel: number;
};

/** What a pilot asks for in one tick. Without an `aim` nobody holds the stick, and the aircraft falls. */
export type PlaneOrders = {
  /** 1 is faster, -1 slower. */
  throttle: number;
  aim: Pick<PlayerInput, "yaw" | "pitch"> | null;
  guns: Trigger;
  bombs: Trigger;
};

const NO_TRIGGER: Trigger = { fire: false, reload: false };

/** What happens to an aircraft without a pilot. */
export const NO_PILOT: PlaneOrders = { throttle: 0, aim: null, guns: NO_TRIGGER, bombs: NO_TRIGGER };

/** Keeps flying the way it does. */
export function straightOn({ yaw }: PlaneState): PlaneOrders {
  return { ...NO_PILOT, aim: { yaw, pitch: 0 } };
}

/** `place` is where its wheels stand. */
export function parkedPlane([x, y, z]: Position, yaw: number, kind: PlaneKind = PlaneKind.fighter): PlaneState {
  const { guns, bombs, flightTicks } = PLANE_TRAITS[kind];
  return {
    kind,
    place: [x, Math.fround(y + PARKED_HEIGHT), z],
    yaw: Math.fround(yaw),
    pitch: 0,
    roll: 0,
    speed: 0,
    turn: 0,
    climb: 0,
    guns: loaded(ARSENAL[guns]),
    bombs: bombs === null ? NO_FIREARM : loaded(ARSENAL[bombs]),
    fuel: flightTicks,
  };
}

/** An aircraft that has just taken off from where it was parked. */
export function launchedPlane(parked: PlaneState): PlaneState {
  const [x, y, z] = parked.place;
  return { ...parked, place: [x, Math.fround(y + LAUNCH_METRES), z], speed: PLANE_TRAITS[parked.kind].speed.cruise };
}
