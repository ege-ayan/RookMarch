import { CORNER, GROUND } from "@rookmarch/shared/maps/hotel-morgenruh/plan";
import type { Position } from "@rookmarch/shared/movement/collision";
import { ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import type { ZombiePose } from "@rookmarch/shared/protocol/night-messages";
import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";
import { Color, MathUtils } from "three";

import type { Light } from "../scene/night/night-light.ts";
import type { Viewpoint } from "../scene/world-view.ts";
import { between, type Pose } from "./figure-pose.ts";
import type { FilmProp } from "./film-props.ts";
import type { ShownProp } from "./film-view.ts";
import type { Player } from "./shot.ts";

/** A place in the hotel: metres east and south of its corner, and up from the ground floor. */
export function at(east: number, up: number, south: number): Position {
  return [CORNER.x + east, GROUND.level * BLOCK_METRES + up, CORNER.z + south];
}

/** Which way each side of the hotel is. */
export const Facing = { north: 0, west: Math.PI / 2, south: Math.PI, east: -Math.PI / 2 } as const;

/** From 0 to 1 between two moments, slowly at both ends. */
export function eased(seconds: number, from: number, to: number): number {
  return MathUtils.smootherstep(seconds, from, to);
}

export function along([x, y, z]: Position, [toX, toY, toZ]: Position, share: number): Position {
  return [x + (toX - x) * share, y + (toY - y) * share, z + (toZ - z) * share];
}

export function yawTowards(from: Position, to: Position): number {
  return Math.atan2(from[0] - to[0], from[2] - to[2]);
}

type Move = {
  from: Position;
  to?: Position;
  look: Position;
  lookTo?: Position;
  /** How much is seen from top to bottom. */
  degrees: number;
  degreesTo?: number;
  /** Seconds that the move takes, and when it begins. */
  over?: number;
  after?: number;
  roll?: number;
  /** How much the hands of whoever holds the camera shake, in metres. */
  shake?: number;
};

/** Where the camera is after so many seconds of a move. */
export function camera(seconds: number, move: Move): Viewpoint {
  const { from, to = from, look, lookTo = look, degrees, degreesTo = degrees } = move;
  const { over = 1, after = 0, roll = 0, shake = 0 } = move;
  const share = eased(seconds, after, after + over);
  const [x, y, z] = along(from, to, share);
  const tremble = (rate: number, phase: number): number =>
    (Math.sin(seconds * rate + phase) + Math.sin(seconds * rate * 2.3 + phase * 3) * 0.6) * shake;
  const eyes: Position = [x + tremble(5.1, 0), y + tremble(6.3, 2), z + tremble(4.7, 4)];
  const target = along(look, lookTo, share);
  const metres = Math.hypot(target[0] - eyes[0], target[2] - eyes[2]);
  return {
    eyes,
    yaw: yawTowards(eyes, target),
    pitch: Math.atan2(target[1] - eyes[1], metres),
    roll: roll + tremble(3.9, 1) * 0.12,
    degrees: MathUtils.lerp(degrees, degreesTo, share),
  };
}

/** Whichever of these has begun last, each with the second from which it holds. The first one holds from the start. */
export function since<Thing>(
  seconds: number,
  things: readonly [first: Thing, ...later: [from: number, thing: Thing][]],
): Thing {
  const [first, ...later] = things;
  return later.findLast(([from]) => seconds >= from)?.[1] ?? first;
}

/** What changes about a pose, and when that is reached. It is held until the next one is on its way. */
export type Key = readonly [at: number, change: Partial<Pose>];

/** How somebody holds themselves who goes from one of these to the next. Repeat one to stay with it for a while. */
export function acted(seconds: number, base: Pose, keys: readonly Key[]): Pose {
  let last: { at: number; pose: Pose } | null = null;
  for (const [when, change] of keys) {
    const pose = { ...base, ...change };
    if (seconds < when) {
      return last === null ? pose : between(last.pose, pose, eased(seconds, last.at, when));
    }
    last = { at: when, pose };
  }
  return last?.pose ?? base;
}

/** Where something is in the world that is there next to somebody: right of, above and behind their feet. */
export function besides(
  { place, yaw, size = 1 }: Omit<Player, "role" | "pose">,
  [right, up, back]: Position,
): Position {
  const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)];
  return [
    place[0] + (right * cos + back * sin) * size,
    place[1] + up * size,
    place[2] + (back * cos - right * sin) * size,
  ];
}

type Grip = { hand: "left" | "right"; prop: FilmProp; lift?: number; yaw?: number; pitch?: number; roll?: number };

/** Something in a hand of somebody. It turns with them, but stays upright. */
export function held(player: Player, { hand, prop, lift = 0, yaw = 0, pitch = 0, roll = 0 }: Grip): ShownProp {
  const [x, y, z] = besides(player, player.pose[hand]);
  return { prop, place: [x, y + lift, z], yaw: player.yaw + yaw, pitch, roll };
}

export function light(place: Position, metres: number, color: string, strength = 1): Light {
  return { place, metres, color: new Color(color).multiplyScalar(strength) };
}

type Corpse = Partial<Omit<ZombiePose, "id" | "feet" | "yaw">>;

/** One of the dead. `id` decides what it looks like, and must be its own within a shot. */
export function corpse(id: number, feet: Position, yaw: number, rest: Corpse = {}): ZombiePose {
  return {
    ...{ id, feet, yaw, kind: ZombieKind.guest, action: ZombieAction.walk },
    ...{ hasHelmet: false, hasLegs: true, afflictions: 0 },
    ...rest,
  };
}

/** One that runs along a line at so many metres a second, from a moment on. */
export function runner(
  id: number,
  {
    from,
    to,
    speed,
    seconds,
    kind = ZombieKind.guest,
  }: {
    from: Position;
    to: Position;
    speed: number;
    seconds: number;
    kind?: ZombieKind;
  },
): ZombiePose {
  const metres = Math.hypot(to[0] - from[0], to[2] - from[2]);
  const share = MathUtils.clamp((seconds * speed) / metres, 0, 1);
  return corpse(id, along(from, to, share), yawTowards(from, to), { kind });
}
