import { MathUtils, type Object3D, Vector3 } from "three";

import { Spring } from "../spring.ts";

/** What whoever holds a weapon does with their feet. */
export type Footwork = {
  /** Metres per second along the ground, 0 in the air. */
  speed: number;
  /** Metres per second to the right of where they look, and upwards. */
  aside: number;
  climb: number;
};

const STEPS_PER_METRE = 2.6;
/** Metres per second at which steps are felt fully. */
const FULL_SPEED = 6;
const PACE_LEFT_PER_SECOND = 1e-4;

/** What a full shot does to a weapon: metres and radians per second. Aimed, it is held firmly. */
const SHOT = { back: 2.3, up: 1.7, roll: 1.1, aimed: 0.42 } as const;
/** How far a weapon stays behind a turn of the eyes, by its speed in radians per second, and at most. */
const LAG = { perSpeed: 0.013, most: 0.085, metres: 0.22 } as const;
/** Radians that it leans, and metres that it stays behind, for each metre per second to the side. */
const STRAFE = { roll: -0.014, metres: -0.0028 } as const;
/** How far it rises while its bearer falls, for each metre per second, at most, and how hard it comes down. */
const FALL = { metres: -0.0065, most: 0.045, landing: 0.17, fastest: 9 } as const;
/** Slower than this nobody lands. */
const LANDING_SPEED = 2.5;
const BREATH = { radiansPerSecond: 1.7, metres: 0.0022, radians: 0.005 } as const;
/** Sights must stay on what they are aimed at. */
const AIMED_SHARE = 0.12;

/** How a weapon moves with the body, the eyes and the shots of whoever holds it, in their view. */
export class WeaponSway {
  /** Metres and radians, on top of where the weapon is held. */
  readonly shift = new Vector3();
  readonly turn = new Vector3();
  /** From -1 to 1, and from 0 to 1: the swing of the steps. */
  side = 0;
  bounce = 0;
  readonly #back = new Spring(4.6, 0.62);
  readonly #up = new Spring(4.2, 0.55);
  readonly #roll = new Spring(3.8, 0.4);
  readonly #lag = { yaw: new Spring(3.2, 0.75), pitch: new Spring(3.2, 0.75) } as const;
  readonly #lean = new Spring(2.2, 0.7);
  readonly #drop = new Spring(2.6, 0.55);
  readonly #speeds = { yaw: 0, pitch: 0 };
  #eyes: { yaw: number; pitch: number } | null = null;
  #stride = 0;
  #pace = 0;
  #breath = 0;
  #climb = 0;
  /** Weapons are thrown to the one side and to the other. */
  #kicks = 0;

  /** `strength` is 1 for a rifle. */
  fire(strength: number, aim: number): void {
    const firm = MathUtils.lerp(1, SHOT.aimed, aim) * strength;
    this.#kicks += 1;
    this.#back.push(SHOT.back * firm);
    this.#up.push(SHOT.up * firm);
    this.#roll.push(SHOT.roll * firm * (this.#kicks % 2 === 0 ? 1 : -0.7));
  }

  /** Watches where the eyes turn. Their angles are in radians. */
  follow({ rotation }: Object3D, seconds: number): void {
    const now = { yaw: rotation.y, pitch: rotation.x };
    if (this.#eyes !== null && seconds > 0) {
      const { yaw, pitch } = this.#eyes;
      this.#speeds.yaw = Math.atan2(Math.sin(now.yaw - yaw), Math.cos(now.yaw - yaw)) / seconds;
      this.#speeds.pitch = (now.pitch - pitch) / seconds;
    }
    this.#eyes = now;
  }

  /** `aim` is 1 for a weapon that is held at the eye, and `sprint` for one that is carried in a sprint. */
  advance({ speed, aside, climb }: Footwork, { aim, sprint }: { aim: number; sprint: number }, seconds: number): void {
    this.#stride += speed * seconds * STEPS_PER_METRE;
    const pace = Math.min(1, speed / FULL_SPEED);
    this.#pace = pace + (this.#pace - pace) * PACE_LEFT_PER_SECOND ** seconds;
    this.#breath += seconds * BREATH.radiansPerSecond;
    if (climb > -1 && this.#climb < -LANDING_SPEED) {
      this.#drop.push(Math.max(-FALL.fastest, this.#climb) * FALL.landing);
    }
    this.#climb = climb;
    const loose = MathUtils.lerp(1, AIMED_SHARE, aim);
    const swing = this.#pace * MathUtils.lerp(1, 0.1, aim) * (1 + sprint * 1.6);
    this.side = Math.sin(this.#stride) * swing;
    // Twice for every pair of steps, and without a jolt between them.
    this.bounce = Math.cos(this.#stride) ** 2 * swing;
    const lag = (turning: number): number => MathUtils.clamp(-turning * LAG.perSpeed, -LAG.most, LAG.most);
    const [yaw, pitch] = [
      this.#lag.yaw.advance(lag(this.#speeds.yaw), seconds) * loose,
      this.#lag.pitch.advance(lag(this.#speeds.pitch), seconds) * loose,
    ];
    const lean = this.#lean.advance(aside, seconds) * loose;
    const drop = this.#drop.advance(MathUtils.clamp(climb * FALL.metres, -FALL.most, FALL.most), seconds) * loose;
    const breath = Math.sin(this.#breath) * loose;
    const [back, up, roll] = [
      this.#back.advance(0, seconds),
      this.#up.advance(0, seconds),
      this.#roll.advance(0, seconds),
    ];
    this.shift.set(
      this.side * 0.013 - yaw * LAG.metres + lean * STRAFE.metres,
      drop - this.bounce * 0.014 + pitch * LAG.metres + breath * BREATH.metres,
      back,
    );
    this.turn.set(up + pitch + drop * 0.6 + breath * BREATH.radians, yaw, roll + lean * STRAFE.roll);
  }
}
