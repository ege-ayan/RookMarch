import { directionOf } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlanePose, TankPose } from "@rookmarch/shared/protocol/poses";
import { plus, turnedOut } from "@rookmarch/shared/vehicles/attitude";
import { isStillOn } from "@rookmarch/shared/vehicles/plane-faults";
import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";
import { Material } from "@rookmarch/shared/world/material";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { Burst } from "../scene/effects/effects-view.ts";
import { DUST } from "./burst-looks.ts";

/** Tracks throw up dust from this speed on, and as much as they can at the second, in metres per second. */
const DUSTY = { from: 1.5, full: 8 } as const;
/** Where a track leaves the ground, in metres from the middle of a tank. */
const TRACK_END = { aside: 1.2, back: 2.7 } as const;
const JUST_BELOW = 0.1;

/** Where the wings of an aircraft end, in metres from its middle. */
const TIPS: readonly Position[] = [
  [-5, 0.1, 0.2],
  [5, 0.1, 0.2],
];
/** Metres per second, per second, that press on an aircraft in a turn before the air at its wing tips turns to mist. */
const HARD_TURN = 30;
const VAPOUR_METRES = 0.55;
/** An aircraft that has moved further than this between two frames has not flown there. */
const LONGEST_FLIGHT = 12;

/** What the tracks of a tank throw up behind it. */
export function trackDust(world: VoxelWorld, { place, yaw, speed, health }: TankPose): Burst[] {
  const effort = Math.min(1, (Math.abs(speed) - DUSTY.from) / (DUSTY.full - DUSTY.from));
  const material = materialUnder(world, place);
  if (effort <= 0 || health === 0 || material === Material.air) {
    return [];
  }
  const back = Math.sign(speed) * TRACK_END.back;
  const color = DUST[material === Material.grass ? Material.soil : material];
  return [-TRACK_END.aside, TRACK_END.aside].map((aside): Burst => {
    const from = plus(place, turnedOut({ yaw, pitch: 0, roll: 0 }, [aside, 0.25, back]));
    const towards = turnedOut({ yaw, pitch: 0, roll: 0 }, [0, 0.7, Math.sign(speed) * 0.8]);
    const [size, seconds] = [0.22 + effort * 0.24, 0.6 + effort * 0.7];
    return { place: from, towards, color, count: 1, size, speed: 1.3, seconds, gravity: -0.4 };
  });
}

/** The mist that the wing tips draw through the air in a hard turn. `before` is the same aircraft a frame ago. */
export function tipVapour(plane: PlanePose, before: PlanePose, seconds: number): Burst[] {
  const flown = Math.hypot(...plus(plane.place, scaled(before.place, -1)));
  const pressure = (angleBetween(plane, before) / seconds) * (flown / seconds);
  if (plane.health === 0 || flown > LONGEST_FLIGHT || pressure < HARD_TURN) {
    return [];
  }
  const steps = Math.ceil(flown / VAPOUR_METRES);
  return TIPS.filter(([x]) => isStillOn(plane, x)).flatMap((tip) => {
    const [from, to] = [plus(before.place, turnedOut(before, tip)), plus(plane.place, turnedOut(plane, tip))];
    return Array.from({ length: steps }, (_, step): Burst => {
      const place = plus(scaled(from, step / steps), scaled(to, 1 - step / steps));
      return {
        place,
        towards: [0, 0, 0],
        color: "#e8edf0",
        count: 1,
        size: 0.12,
        speed: 0.1,
        seconds: 0.7,
        gravity: 0,
      };
    });
  });
}

function materialUnder(world: VoxelWorld, [x, y, z]: Position): Material {
  const blockAt = (metres: number): number => Math.floor(metres / BLOCK_METRES);
  return world.materialAt(blockAt(x), blockAt(y - JUST_BELOW), blockAt(z));
}

function angleBetween(one: PlanePose, other: PlanePose): number {
  const [ahead, before] = [directionOf(one.yaw, one.pitch), directionOf(other.yaw, other.pitch)];
  return Math.hypot(...plus(ahead, scaled(before, -1)));
}

function scaled([x, y, z]: Position, by: number): Position {
  return [x * by, y * by, z * by];
}
