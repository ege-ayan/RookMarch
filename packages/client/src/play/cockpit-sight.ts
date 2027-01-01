import { directionOf } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { plus, turnedIn, turnedOut } from "@rookmarch/shared/vehicles/attitude";
import type { PlaneState } from "@rookmarch/shared/vehicles/plane";
import { Euler, MathUtils, Quaternion } from "three";

import { cockpitPlan } from "../scene/cockpits/cockpit-plans.ts";
import { PLANE_VOXEL_METRES } from "../scene/planes/plane-parts.ts";
import { Spring } from "../scene/spring.ts";
import type { Viewpoint } from "../scene/world-view.ts";
import type { Look } from "./follow-view.ts";

/** Upright degrees that a pilot sees, freely and while they aim. */
const DEGREES = { free: 64, aiming: 30 } as const;
/** How far a pilot can turn their head, in radians. */
const NECK = { aside: 2.7, up: 1.35, down: -1.05 } as const;
/** A pilot holds their head against the lean of the aircraft, by so many radians at most. */
const LEVELLED = 0.3;
/** Whoever looks back leans over to see past the armour, in metres. */
const LOOKING_BACK = { from: 1.2, aside: 0.13, up: 0.03 } as const;
/** How a pilot is pressed into the seat and thrown about, in metres for each unit of what the aircraft does. */
const PRESSED = { climb: -0.035, turn: -0.018, faster: 0.0022, aside: 0.02, most: 0.07 } as const;
/** An engine shakes all that is bolted to it, in metres and in radians per second. */
const RATTLE = { metres: 0.0011, rates: [83, 97] } as const;
/** The guns throw back the head with each shot, in metres per second. */
const GUN_KICK = 0.16;

/** What an aircraft does to its pilot. */
type Moving = Pick<PlaneState, "kind" | "make" | "place" | "yaw" | "pitch" | "roll" | "speed" | "turn" | "climb">;

/** The head of a pilot in their cockpit. */
export class PilotHead {
  readonly #down = new Spring(2.2, 0.7);
  readonly #aside = new Spring(2, 0.7);
  readonly #back = new Spring(3, 0.6);
  #speed = 0;
  #age = 0;

  /** Lets the shot of the aircraft's guns be felt. */
  feelShot(): void {
    this.#back.push(GUN_KICK);
  }

  advance({ climb, turn, speed }: Moving, seconds: number): void {
    const { most } = PRESSED;
    const within = (metres: number): number => MathUtils.clamp(metres, -most, most);
    const faster = seconds > 0 ? (speed - this.#speed) / seconds : 0;
    this.#speed = speed;
    this.#age += seconds;
    this.#down.advance(within(climb * PRESSED.climb + Math.abs(turn) * PRESSED.turn), seconds);
    this.#aside.advance(within(turn * PRESSED.aside), seconds);
    this.#back.advance(within(faster * PRESSED.faster), seconds);
  }

  /** What the pilot of this aircraft sees who looks that way. */
  viewpoint(plane: Moving, look: Look, isAiming: boolean): Viewpoint {
    const [x, y, z] = turnedIn(plane, directionOf(look.yaw, look.pitch));
    const aside = MathUtils.clamp(Math.atan2(-x, -z), -NECK.aside, NECK.aside);
    const up = MathUtils.clamp(Math.asin(MathUtils.clamp(y, -1, 1)), NECK.down, NECK.up);
    const head = new Quaternion()
      .setFromEuler(new Euler(plane.pitch, plane.yaw, plane.roll, "YXZ"))
      .multiply(
        new Quaternion().setFromEuler(new Euler(up, aside, -Math.sin(plane.roll) * LEVELLED * Math.cos(aside), "YXZ")),
      );
    const turned = new Euler().setFromQuaternion(head, "YXZ");
    return {
      eyes: plus(plane.place, turnedOut(plane, this.#eyes(plane, aside))),
      yaw: turned.y,
      pitch: turned.x,
      roll: turned.z,
      degrees: isAiming ? DEGREES.aiming : DEGREES.free,
    };
  }

  /** In metres from the middle of the aircraft. */
  #eyes(plane: Moving, aside: number): Position {
    const [x, y, z] = cockpitPlan(plane).eyes;
    const back = MathUtils.smoothstep(Math.abs(aside), LOOKING_BACK.from, NECK.aside);
    const [shakes, trembles] = RATTLE.rates.map((rate) => Math.sin(this.#age * rate) * RATTLE.metres);
    return [
      x * PLANE_VOXEL_METRES - Math.sign(aside) * back * LOOKING_BACK.aside + this.#aside.value + (shakes ?? 0),
      y * PLANE_VOXEL_METRES + back * LOOKING_BACK.up + this.#down.value + (trembles ?? 0),
      z * PLANE_VOXEL_METRES + this.#back.value,
    ];
  }
}
