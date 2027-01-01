import { shortestTurn } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerPose } from "@rookmarch/shared/protocol/poses";
import { MathUtils } from "three";

/** What a soldier's movements have led to so far. */
export type Motion = {
  /** For how many seconds they have been seen. */
  age: number;
  /** In radians. Goes on with every step, and back with every step backwards. */
  stride: number;
  /** 0 is standing and 1 is running. */
  effort: number;
  /** 0 is walking at most and 1 is sprinting. */
  sprint: number;
  /** Where their legs point, in radians to the left of where they look. */
  heading: number;
  /** Which way they go for where they look, each from -1 to 1. */
  ahead: number;
  aside: number;
  /** How crouched they are, from 0 to 1. */
  crouch: number;
  /** 0 is on their feet or knees and 1 is flat on the ground. */
  prone: number;
  /** 0 is on the ground and 1 is in the air. */
  air: number;
  /** How much a landing still bends their knees, from 0 to 1. */
  landing: number;
  /** 0 is on their feet and 1 is lying on the ground. */
  fall: number;
  /** How far a blow has gone: 0 when it begins, 1 when it is over. */
  blow: number;
  /** 0 is holding a weapon ready and 1 is loading it. */
  load: number;
  /** For how many seconds they have been loading. */
  loading: number;
  /** 1 just after a shot, and 0 soon after it. */
  recoil: number;
  /** 0 is carrying a weapon and 1 is pointing it where they look, as whoever aims or has just fired does. */
  ready: number;
  /** 1 just after they were hit, and 0 soon after. */
  flinch: number;
  /** 0 is on their feet and 1 is pulling themselves up on something. */
  climb: number;
  /** 0 is on their feet and 1 is keeping afloat with their arms. */
  swim: number;
  /** From 0 to 1, by chance: how they would fall if they died now. */
  luck: number;
};

/** A run takes longer steps than a walk. */
const STRIDE_RADIANS_PER_METRE = { walk: 3.3, run: 2.35 } as const;

/** Metres per second at which the legs swing fully. */
const FULL_EFFORT_SPEED = 5;
/** Faster than anyone walks. */
const SPRINT_SPEED = 5.5;
/** Slower than this nobody goes anywhere. */
const STANDING_SPEED = 0.3;
/** How quickly things follow a change: these shares are left after a second. */
const LEFT_PER_SECOND = {
  gait: 1e-4,
  heading: 1e-4,
  crouch: 1e-5,
  prone: 2e-4,
  landing: 2e-4,
  recoil: 1e-5,
  flinch: 1e-3,
  climb: 1e-6,
  swim: 1e-3,
  raising: 1e-7,
  lowering: 2e-2,
} as const;
const FALL_SECONDS = 0.75;
const BLOW_SECONDS = 0.55;
const LOAD_SECONDS = 0.2;
/** Whoever has fired keeps the weapon up for this long. */
const READY_RECOIL = 1e-3;

/** Someone who rises or falls faster than this, and for longer than a step takes, is in the air. */
const AIR = { metresPerSecond: 1.6, seconds: 0.16, landingSeconds: 0.09, aloft: 0.6, resting: 0.08 } as const;
/** The legs turn towards where somebody goes by at most this much. Beyond a right angle they go backwards. */
const MOST_HEADING = 0.95;
const BACKWARDS_FROM = 1.75;

export const AT_REST: Motion = {
  age: 0,
  stride: 0,
  effort: 0,
  sprint: 0,
  heading: 0,
  ahead: 0,
  aside: 0,
  crouch: 0,
  prone: 0,
  air: 0,
  landing: 0,
  fall: 0,
  blow: 1,
  load: 0,
  loading: 0,
  recoil: 0,
  ready: 0,
  flinch: 0,
  climb: 0,
  swim: 0,
  luck: 0,
};

/** How a soldier moves `seconds` after they were seen last. Whoever is carried or hangs in the air takes no steps. */
export function nextMotion(
  { feet: from, motion }: { feet: Position; motion: Motion },
  { pose, isCarried }: { pose: PlayerPose; isCarried: boolean },
  seconds: number,
): Motion {
  if (seconds <= 0) {
    return motion;
  }
  const { feet, isAlive, isReloading, isParachuting, isAiming, isLit, isProne } = pose;
  const isWalking = isAlive && !isCarried && !isParachuting;
  const way = isWalking ? ([feet[0] - from[0], feet[2] - from[2]] as const) : ([0, 0] as const);
  // A torch under a barrel only shows the way while the weapon points there.
  const isReady = isAiming || isLit || isProne || motion.recoil > READY_RECOIL;
  const recoil = motion.recoil * LEFT_PER_SECOND.recoil ** seconds;
  return {
    ...gaitOf(motion, way, pose.yaw, seconds),
    ...airOf(motion, isWalking ? (feet[1] - from[1]) / seconds : 0, seconds),
    age: motion.age + seconds,
    luck: isAlive ? (motion.luck + seconds * 7.3) % 1 : motion.luck,
    crouch: eased(motion.crouch, pose.isCrouched ? 1 : 0, LEFT_PER_SECOND.crouch, seconds),
    // Whoever dies on the ground stays there.
    prone: isAlive ? eased(motion.prone, isProne ? 1 : 0, LEFT_PER_SECOND.prone, seconds) : motion.prone,
    fall: isAlive ? 0 : Math.min(1, motion.fall + seconds / FALL_SECONDS),
    blow: Math.min(1, motion.blow + seconds / BLOW_SECONDS),
    load: MathUtils.clamp(motion.load + ((isReloading ? 1 : -1) * seconds) / LOAD_SECONDS, 0, 1),
    loading: isReloading ? motion.loading + seconds : 0,
    recoil,
    ready: eased(motion.ready, isReady ? 1 : 0, isReady ? LEFT_PER_SECOND.raising : LEFT_PER_SECOND.lowering, seconds),
    ...handsOf(motion, pose, seconds),
    flinch: motion.flinch * LEFT_PER_SECOND.flinch ** seconds,
  };
}

/** What somebody needs both hands for. */
function handsOf(
  { climb, swim }: Motion,
  { isAlive, isClimbing, isSwimming }: PlayerPose,
  seconds: number,
): Pick<Motion, "climb" | "swim"> {
  return {
    climb: eased(climb, isClimbing && isAlive ? 1 : 0, LEFT_PER_SECOND.climb, seconds),
    swim: eased(swim, isSwimming && isAlive ? 1 : 0, LEFT_PER_SECOND.swim, seconds),
  };
}

type Gait = Pick<Motion, "stride" | "effort" | "sprint" | "heading" | "ahead" | "aside">;

function gaitOf(motion: Motion, [east, south]: readonly [number, number], yaw: number, seconds: number): Gait {
  const metres = Math.hypot(east, south);
  const speed = metres / seconds;
  const isMoving = speed > STANDING_SPEED;
  // To the left of where they look.
  const angle = isMoving ? shortestTurn(yaw, Math.atan2(-east, -south)) : 0;
  const isBackwards = Math.abs(angle) > BACKWARDS_FROM;
  const legs = isBackwards ? shortestTurn(Math.PI, angle) : angle;
  const { walk, run } = STRIDE_RADIANS_PER_METRE;
  const follow = (from: number, to: number): number => eased(from, to, LEFT_PER_SECOND.gait, seconds);
  return {
    stride: motion.stride + metres * MathUtils.lerp(walk, run, motion.effort) * (isBackwards ? -1 : 1),
    effort: follow(motion.effort, Math.min(1, speed / FULL_EFFORT_SPEED)),
    sprint: follow(motion.sprint, speed > SPRINT_SPEED ? 1 : 0),
    heading: eased(
      motion.heading,
      MathUtils.clamp(legs, -MOST_HEADING, MOST_HEADING),
      LEFT_PER_SECOND.heading,
      seconds,
    ),
    ahead: follow(motion.ahead, isMoving ? Math.cos(angle) : 0),
    aside: follow(motion.aside, isMoving ? -Math.sin(angle) : 0),
  };
}

/** `climb` is in metres per second. */
function airOf({ air, landing }: Motion, climb: number, seconds: number): Pick<Motion, "air" | "landing"> {
  // At the top of a jump they hardly climb any more, but only the ground stops them.
  const isAloft = air > AIR.aloft && Math.abs(climb) > AIR.resting;
  const isInTheAir = isAloft || Math.abs(climb) > AIR.metresPerSecond;
  const next = isInTheAir ? air + seconds / AIR.seconds : air - seconds / AIR.landingSeconds;
  const left = landing * LEFT_PER_SECOND.landing ** seconds;
  return { air: MathUtils.clamp(next, 0, 1), landing: isInTheAir ? left : Math.max(left, air) };
}

/** `left` is the share of the way that is still to go after a second. */
function eased(from: number, to: number, left: number, seconds: number): number {
  return to + (from - to) * left ** seconds;
}
