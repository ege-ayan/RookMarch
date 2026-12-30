import type { Soldier } from "@rookmarch/shared/combat/soldier";
import { leanToRight } from "@rookmarch/shared/movement/leaning";
import { isSwimming } from "@rookmarch/shared/movement/swimming";

import { Spring } from "../scene/spring.ts";
import type { Viewpoint } from "../scene/world-view.ts";

const STEPS_PER_METRE = 2.6;
const FULL_SPEED = 6;
const PACE_LEFT_PER_SECOND = 1e-4;
/** How far steps move the eyes, in metres. Aimed, the head is held still. */
const STEP = { up: 0.024, aside: 0.012, aimed: 0.2 } as const;
/** Radians that the head leans for each metre per second to the side. */
const LEAN = -0.0026;
/** The same for each metre that they lean out from behind a corner. */
const PEEK = -0.24;
/** How somebody who pulls themselves up looks at their hands, in radians, and how their head rolls with each pull. */
const PULL = { nod: -0.16, roll: 0.05, perSecond: 9 } as const;
/** How the head of a swimmer goes up and down, in metres and radians. */
const SWELL = { up: 0.045, roll: 0.018, perSecond: 1.9, perSpeed: 0.55 } as const;
/** How hard a landing bends the knees, for each metre per second of the fall. */
const LANDING = { push: 0.16, slowest: 2.5, fastest: 11 } as const;

/** Moves the eyes with the steps, climbs and landings of the player. */
export class HeadMotion {
  readonly #knees = new Spring(2.4, 0.6);
  readonly #lean = new Spring(2, 0.8);
  #stride = 0;
  #pace = 0;
  #climb = 0;
  #still = 0;
  #peek = 0;
  /** How much of them is busy with climbing, from 0 to 1, and for how many seconds. */
  #pull = 0;
  #pulling = 0;
  /** How much of them is in the water, from 0 to 1, and how far its waves have gone, in radians. */
  #swim = 0;
  #swell = 0;

  /** `yaw` is where they look. */
  advance({ body }: Soldier, { yaw, isAiming }: { yaw: number; isAiming: boolean }, seconds: number): void {
    const follow = (from: number, to: number): number => to + (from - to) * PACE_LEFT_PER_SECOND ** seconds;
    const [east, up, south] = body.velocity;
    const isAfloat = isSwimming(body);
    const pace = Math.hypot(east, south);
    const speed = body.isGrounded && !isAfloat ? pace : 0;
    this.#swim = follow(this.#swim, isAfloat ? 1 : 0);
    this.#swell += (SWELL.perSecond + pace * SWELL.perSpeed) * seconds;
    this.#stride += speed * seconds * STEPS_PER_METRE;
    this.#pace = follow(this.#pace, Math.min(1, speed / FULL_SPEED));
    this.#still = follow(this.#still, isAiming ? 1 : 0);
    this.#peek = follow(this.#peek, leanToRight(body.lean, yaw));
    this.#pull = follow(this.#pull, body.climbTicks > 0 ? 1 : 0);
    this.#pulling = body.climbTicks > 0 ? this.#pulling + seconds : 0;
    if (body.isGrounded && this.#climb < -LANDING.slowest) {
      this.#knees.push(Math.max(-LANDING.fastest, this.#climb) * LANDING.push);
    }
    this.#climb = body.isGrounded ? 0 : up;
    this.#knees.advance(0, seconds);
    this.#lean.advance(east * Math.cos(yaw) - south * Math.sin(yaw), seconds);
  }

  moved(viewpoint: Viewpoint): Viewpoint {
    const [x, y, z] = viewpoint.eyes;
    const swing = this.#pace * (1 - this.#still * (1 - STEP.aimed));
    const aside = Math.sin(this.#stride) * STEP.aside * swing;
    const up =
      -(Math.cos(this.#stride) ** 2) * STEP.up * swing +
      this.#knees.value +
      Math.sin(this.#swell) * SWELL.up * this.#swim;
    const pull = this.#pull * Math.sin(this.#pulling * PULL.perSecond) * PULL.roll;
    const rolling = this.#swim * Math.sin(this.#swell * 0.5) * SWELL.roll;
    return {
      ...viewpoint,
      eyes: [x + Math.cos(viewpoint.yaw) * aside, y + up, z - Math.sin(viewpoint.yaw) * aside],
      pitch: Math.max(-Math.PI / 2, viewpoint.pitch + this.#pull * PULL.nod),
      roll: this.#lean.value * LEAN + this.#peek * PEEK + pull + rolling,
    };
  }
}
