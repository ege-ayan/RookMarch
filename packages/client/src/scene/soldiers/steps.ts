import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerPose } from "@rookmarch/shared/protocol/poses";
import { MathUtils } from "three";

import type { Motion } from "./soldier-rig.ts";

const STRIDE_RADIANS_PER_METRE = 3.2;

/** Metres per second at which the legs swing fully. */
const FULL_EFFORT_SPEED = 5;
/** Faster than anyone walks. */
const SPRINT_SPEED = 5.5;
/** How quickly the swing follows a change of speed: this share is left after a second. */
const EASING_LEFT_PER_SECOND = 1e-4;
const FALL_SECONDS = 0.45;
const BLOW_SECONDS = 0.55;
const LOAD_SECONDS = 0.2;

export const AT_REST: Motion = { stride: 0, effort: 0, sprint: 0, fall: 0, blow: 1, load: 0, loading: 0 };

/** How a soldier moves `seconds` after they were seen last. Whoever is carried or hangs in the air takes no steps. */
export function nextMotion(
  { feet: from, motion }: { feet: Position; motion: Motion },
  { pose, isCarried }: { pose: PlayerPose; isCarried: boolean },
  seconds: number,
): Motion {
  if (seconds <= 0) {
    return motion;
  }
  const { feet, isAlive, isReloading, isParachuting } = pose;
  const isWalking = isAlive && !isCarried && !isParachuting;
  const metres = isWalking ? Math.hypot(feet[0] - from[0], feet[2] - from[2]) : 0;
  const speed = metres / seconds;
  const eased = 1 - EASING_LEFT_PER_SECOND ** seconds;
  const effort = Math.min(1, speed / FULL_EFFORT_SPEED);
  const sprint = speed > SPRINT_SPEED ? 1 : 0;
  return {
    stride: motion.stride + metres * STRIDE_RADIANS_PER_METRE,
    effort: motion.effort + (effort - motion.effort) * eased,
    sprint: motion.sprint + (sprint - motion.sprint) * eased,
    fall: isAlive ? 0 : Math.min(1, motion.fall + seconds / FALL_SECONDS),
    blow: Math.min(1, motion.blow + seconds / BLOW_SECONDS),
    load: MathUtils.clamp(motion.load + ((isReloading ? 1 : -1) * seconds) / LOAD_SECONDS, 0, 1),
    loading: isReloading ? motion.loading + seconds : 0,
  };
}
