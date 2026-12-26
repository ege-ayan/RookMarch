import { type FirearmState, loaded, type Trigger } from "../combat/firearm.ts";
import { BOMB, WING_GUNS } from "../combat/mounted-arms.ts";
import type { Position } from "../movement/collision.ts";
import type { PlayerInput } from "../movement/player.ts";
import { TEAMS, type Team } from "../team.ts";
import type { Attitude } from "./attitude.ts";

export const PLANES_PER_TEAM = 1;
export const PLANE_COUNT = PLANES_PER_TEAM * TEAMS.length;
export const FULL_PLANE_HEALTH = 400;

/** How far the middle of an aircraft on the ground is above it, in metres. */
export const PARKED_HEIGHT = 1.3;
/** Whoever gets in begins in the air, this far above where the aircraft stood. */
const LAUNCH_METRES = 45;

/** Metres per second. */
export const CRUISE_SPEED = 46;

/** Everything about an aircraft that carries over from one tick to the next, but for its pilot and health. */
export type PlaneState = Attitude & {
  /** Its middle. */
  place: Position;
  /** Metres per second, the way that it points. */
  speed: number;
  /** Radians per second, to the left. */
  turn: number;
  /** Radians per second, upwards. */
  climb: number;
  guns: FirearmState;
  bombs: FirearmState;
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
export function parkedPlane([x, y, z]: Position, yaw: number): PlaneState {
  const still = { pitch: 0, roll: 0, speed: 0, turn: 0, climb: 0, guns: loaded(WING_GUNS), bombs: loaded(BOMB) };
  return { place: [x, Math.fround(y + PARKED_HEIGHT), z], yaw: Math.fround(yaw), ...still };
}

/** An aircraft that has just taken off from where it was parked. */
export function launchedPlane(parked: PlaneState): PlaneState {
  const [x, y, z] = parked.place;
  return { ...parked, place: [x, Math.fround(y + LAUNCH_METRES), z], speed: CRUISE_SPEED };
}

/** The first aircraft are those of the first team. */
export function teamOfPlane(id: number): Team {
  const team = TEAMS[Math.floor(id / PLANES_PER_TEAM)];
  if (team === undefined) {
    throw new RangeError(`There is no aircraft ${id}.`);
  }
  return team;
}
