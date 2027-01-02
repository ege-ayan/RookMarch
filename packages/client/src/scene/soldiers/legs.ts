import { MathUtils, type Object3D } from "three";

import { joint } from "./joint.ts";
import { FOOT_HEIGHT, HIP_ACROSS, SHIN_LENGTH, THIGH_LENGTH } from "./soldier-model.ts";
import type { Motion } from "./steps.ts";

export const LEFT = -1;
export const RIGHT = 1;
type Side = typeof LEFT | typeof RIGHT;

/** Angles of a leg in radians: how far the thigh is raised, the knee bent, and the leg spread. */
export type Stance = { thigh: number; knee: number; spread: number };
type Pair = Readonly<Record<Side, Stance>>;

/** With one foot ahead of the other, as whoever holds a weapon stands. */
const UPRIGHT: Pair = {
  [LEFT]: { thigh: 0.2, knee: 0.16, spread: 0.07 },
  [RIGHT]: { thigh: -0.1, knee: 0.14, spread: 0.1 },
};
/** Low on the right knee. */
const KNEELING: Pair = {
  [LEFT]: { thigh: 1.62, knee: 1.4, spread: 0.12 },
  [RIGHT]: { thigh: 0.92, knee: 2.36, spread: 0.16 },
};
/** Bent low, but on both feet. */
const STALKING: Pair = {
  [LEFT]: { thigh: 1.3, knee: 2.05, spread: 0.08 },
  [RIGHT]: { thigh: 1.3, knee: 2.05, spread: 0.08 },
};
/** The knees are drawn up in a jump, one further than the other. */
const IN_THE_AIR: Pair = {
  [LEFT]: { thigh: 0.75, knee: 1.25, spread: 0.08 },
  [RIGHT]: { thigh: 0.15, knee: 0.85, spread: 0.12 },
};
/** Whoever is down sits on the ground with the legs out. */
const SITTING: Pair = {
  [LEFT]: { thigh: 1.45, knee: 0.25, spread: 0.1 },
  [RIGHT]: { thigh: 1.45, knee: 0.4, spread: 0.12 },
};
const SITTING_HEIGHT = 1.6;
/** Stretched out behind, as seen from hips that lie as well. */
const LYING: Pair = {
  [LEFT]: { thigh: 0.02, knee: 0.06, spread: 0.2 },
  [RIGHT]: { thigh: 0.02, knee: 0.06, spread: 0.14 },
};
const LYING_HEIGHT = 2.3;
/** How far a leg is drawn up to push a crawler on, in radians, and how the toes point back. */
const CRAWL = { spread: 0.5, knee: 0.55, toes: -1.2 } as const;
/** Nobody crawls as fast as they walk, so a crawl is in full swing long before a walk is. */
const CRAWL_EFFORT = 4.5;

/** What is left once nobody holds them any more. */
const LIMP: Pair = {
  [LEFT]: { thigh: 0.5, knee: 0.85, spread: 0.2 },
  [RIGHT]: { thigh: 0.05, knee: 0.2, spread: 0.16 },
};

/** How far a leg swings at a walk and at a run, how far its knee bends meanwhile, and how far the toes trail. */
const SWING = { walk: 0.42, run: 0.78, knee: 1.45, toes: 0.95, heel: 0.3 } as const;
/** How high a run lifts the whole body off the ground, in voxels. */
const FLIGHT = 1;

/** Both legs of a soldier, from the hips down. */
export class Legs {
  readonly hips: Object3D;
  readonly #legs: readonly { side: Side; hip: Object3D; knee: Object3D; ankle: Object3D }[];

  constructor(body: Object3D) {
    this.hips = joint(body);
    this.#legs = ([LEFT, RIGHT] as const).map((side) => {
      const hip = joint(this.hips, side * HIP_ACROSS);
      // Spread first and then swung, so that a leg swings beside the other one.
      hip.rotation.order = "ZXY";
      const knee = joint(hip, 0, -THIGH_LENGTH);
      return { side, hip, knee, ankle: joint(knee, 0, -SHIN_LENGTH) };
    });
  }

  /** The joints that thighs, shins and feet hang from. */
  get joints(): readonly { hip: Object3D; knee: Object3D; ankle: Object3D }[] {
    return this.#legs;
  }

  /** Takes the step that is due and returns how high the hips are then, in voxels. */
  pose(motion: Motion, isDown: boolean): number {
    const { stride, effort, air, prone } = motion;
    // What the hips do not turn towards where somebody goes, the legs do by swinging aside.
    const across = Math.hypot(motion.ahead, motion.aside) > 0.1 ? this.#across(motion) : 0;
    const swing = MathUtils.lerp(SWING.walk, SWING.run, effort) * Math.min(1, effort * 3) * (1 - air) * (1 - prone);
    const crawl = Math.min(1, effort * CRAWL_EFFORT) * prone * (1 - motion.fall);
    let height = isDown ? SITTING_HEIGHT : 0;
    for (const { side, hip, knee, ankle } of this.#legs) {
      const rest = isDown ? SITTING[side] : this.#rest(side, motion);
      const [forth, lifted] = [Math.sin(stride) * side * swing, Math.max(0, Math.cos(stride) * side)];
      const lift = lifted * Math.min(1, effort * 1.6) * (1 - air) * (1 - prone);
      const thigh = rest.thigh + forth * Math.cos(across) + lift * 0.22 * effort;
      const bend = rest.knee + lift * SWING.knee * (0.45 + 0.55 * effort) + effort * 0.12 + lifted * crawl * CRAWL.knee;
      const spread = rest.spread + lifted * crawl * CRAWL.spread;
      hip.rotation.set(thigh, 0, side * spread - forth * Math.sin(across));
      knee.rotation.x = -bend;
      // The foot is flat on the ground, lands on its heel and leaves with its toes last.
      const heel = Math.max(0, Math.sin(stride) * side) * SWING.heel * effort;
      const flat = MathUtils.clamp(bend - thigh - lift * SWING.toes + heel, -0.9, 0.7);
      ankle.rotation.x = MathUtils.lerp(flat, CRAWL.toes, prone);
      height = Math.max(height, THIGH_LENGTH * Math.cos(thigh) + SHIN_LENGTH * Math.cos(thigh - bend) + FOOT_HEIGHT);
    }
    const upright = height + Math.sin(stride) ** 2 * FLIGHT * effort ** 2 * (1 - motion.crouch);
    return MathUtils.lerp(upright, LYING_HEIGHT, prone);
  }

  /** Bends both legs like this on a seat that faces `yaw`, in radians to the left of where they look. */
  sit(legs: Stance, yaw: number): void {
    this.hips.rotation.set(0, yaw, 0);
    for (const { side, hip, knee, ankle } of this.#legs) {
      hip.rotation.set(legs.thigh, 0, side * legs.spread);
      knee.rotation.x = -legs.knee;
      ankle.rotation.x = 0.1;
    }
  }

  #rest(side: Side, { effort, crouch, prone, air, landing, fall }: Motion): Stance {
    const moving = Math.min(1, effort * 4);
    const low = between(KNEELING[side], STALKING[side], moving);
    const upright = between(UPRIGHT[side], { thigh: 0.06, knee: 0.1, spread: 0.02 }, moving);
    const standing = between(upright, low, crouch);
    // The knees give way first, and lie as they will at last.
    const giving = Math.max(landing * 0.45 * (1 - crouch), Math.sin(fall * Math.PI) * 0.5);
    const bent = between(standing, STALKING[side], giving);
    const held = between(between(bent, IN_THE_AIR[side], air), LIMP[side], fall);
    return between(held, LYING[side], prone);
  }

  #across({ ahead, aside, heading }: Motion): number {
    const goes = Math.atan2(-aside, ahead);
    const legs = Math.cos(goes - heading) < 0 ? goes + Math.PI : goes;
    return Math.atan2(Math.sin(legs - heading), Math.cos(legs - heading));
  }
}

function between(from: Stance, to: Stance, share: number): Stance {
  return {
    thigh: MathUtils.lerp(from.thigh, to.thigh, share),
    knee: MathUtils.lerp(from.knee, to.knee, share),
    spread: MathUtils.lerp(from.spread, to.spread, share),
  };
}
