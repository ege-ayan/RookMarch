import { RIFLE } from "@rookmarch/shared/combat/rifle";
import { Group, InstancedMesh, MathUtils, type Object3D } from "three";

import type { Haze } from "../finish.ts";
import { type ModelBox, modelGeometry } from "../solid/box-model.ts";
import { solidMaterial } from "../solid/solid-material.ts";
import { RIFLE_MODEL, RIFLE_VOXEL_METRES, SIGHT_HEIGHT } from "./rifle-model.ts";

/** What the player does with the rifle in their hands. */
export type RifleHandling = {
  isAiming: boolean;
  reloadTicks: number;
  /** Metres per second along the ground, 0 in the air. */
  speed: number;
  isSprinting: boolean;
};

const IDLE: RifleHandling = { isAiming: false, reloadTicks: 0, speed: 0, isSprinting: false };

const SLEEVE = "#6d6a45";
const SKIN = "#c99a74";

const HANDS: readonly ModelBox[] = [
  { from: [-1.6, -4.4, 0.5], to: [1.6, -1, 4], color: SKIN },
  { from: [-0.6, -9.5, 3], to: [3.8, -3.6, 9], color: SLEEVE },
  { from: [0.4, -15, 7], to: [5, -8, 17], color: SLEEVE },
  { from: [-2, -3, -24], to: [1.6, -0.6, -19], color: SKIN },
  { from: [-4.4, -7.6, -21], to: [0, -2.8, -14], color: SLEEVE },
  { from: [-6.6, -12, -15], to: [-1.8, -6.6, -4], color: SLEEVE },
];

/** Metres from the eyes: right, up and ahead. */
const FROM_HIP = { x: 0.15, y: -0.17, z: -0.34 } as const;
const AIMED = { x: 0, y: -SIGHT_HEIGHT * RIFLE_VOXEL_METRES, z: -0.33 } as const;

/** Carried across the chest, the muzzle to the left. Turns are in radians. */
const SPRINTING = { x: 0.1, y: -0.2, z: -0.36, pitch: -0.12, yaw: 0.95, roll: 0.3 } as const;

/** How quickly the rifle changes places, and rests after a shot: these shares are left after a second. */
const AIM_LEFT_PER_SECOND = 1e-7;
const SPRINT_LEFT_PER_SECOND = 1e-5;
const KICK_LEFT_PER_SECOND = 1e-5;

/** The rifle stays ready this long after a shot, even while running on. */
const READY_SECONDS = 0.5;
const STEPS_PER_METRE = 2.6;

/** The rifle as its holder sees it. */
export class HeldRifle {
  /** Put this where the eyes are, turned the way they look. */
  readonly group = new Group();
  readonly #rifle = new Group();
  readonly #mesh: InstancedMesh;
  #aim = 0;
  #sprint = 0;
  #kick = 0;
  #sinceShot = READY_SECONDS;
  #stride = 0;

  constructor(haze: Haze) {
    this.#mesh = new InstancedMesh(modelGeometry([...RIFLE_MODEL, ...HANDS]), solidMaterial(haze), 1);
    this.#mesh.setMatrixAt(0, this.#mesh.matrix.identity());
    this.#mesh.frustumCulled = false;
    this.#rifle.scale.setScalar(RIFLE_VOXEL_METRES);
    this.#rifle.add(this.#mesh);
    this.group.add(this.#rifle);
    this.group.visible = false;
  }

  /** From 0, held at the hip, to 1, held at the eye. */
  get aim(): number {
    return this.#aim;
  }

  /** From 0 to 1: how far the rifle is lowered for a sprint. */
  get sprint(): number {
    return this.#sprint;
  }

  /** Lets the rifle kick. It is up at once, whatever its holder was doing. */
  fire(): void {
    this.#kick = 1;
    this.#sprint = 0;
    this.#sinceShot = 0;
  }

  follow(eyes: Object3D): void {
    this.group.position.copy(eyes.position);
    this.group.quaternion.copy(eyes.quaternion);
  }

  /** Shows the rifle `seconds` after the last frame, or hides it for null. */
  show(handling: RifleHandling | null, seconds: number): void {
    this.group.visible = handling !== null;
    const { isAiming, reloadTicks, speed, isSprinting } = handling ?? IDLE;
    this.#sinceShot += seconds;
    const wantedAim = isAiming && reloadTicks === 0 ? 1 : 0;
    this.#aim = wantedAim + (this.#aim - wantedAim) * AIM_LEFT_PER_SECOND ** seconds;
    const wantedSprint = isSprinting && reloadTicks === 0 && this.#sinceShot >= READY_SECONDS ? 1 : 0;
    this.#sprint = wantedSprint + (this.#sprint - wantedSprint) * SPRINT_LEFT_PER_SECOND ** seconds;
    this.#kick *= KICK_LEFT_PER_SECOND ** seconds;
    this.#stride += speed * seconds * STEPS_PER_METRE;
    const sway = Math.min(1, speed / 6) * (1 - this.#aim * 0.9) * (1 + this.#sprint * 1.6);
    const [side, bounce] = [Math.sin(this.#stride) * sway, Math.abs(Math.cos(this.#stride)) * sway];
    const dip = lowered(reloadTicks);
    const between = (axis: "x" | "y" | "z"): number =>
      MathUtils.lerp(MathUtils.lerp(FROM_HIP[axis], SPRINTING[axis], this.#sprint), AIMED[axis], this.#aim);
    this.#rifle.position.set(
      between("x") + side * 0.012,
      between("y") - bounce * 0.012 - dip * 0.12,
      between("z") + this.#kick * 0.05,
    );
    this.#rifle.rotation.set(
      this.#kick * 0.05 * (1.3 - this.#aim) + dip * 0.5 + this.#sprint * (SPRINTING.pitch - bounce * 0.03),
      dip * 0.35 + this.#sprint * (SPRINTING.yaw + side * 0.04),
      dip * 0.4 + this.#sprint * (SPRINTING.roll + side * 0.03),
    );
  }

  dispose(): void {
    this.#mesh.geometry.dispose();
    this.#mesh.dispose();
  }
}

/** From 0 to 1: how far the rifle is lowered while reloading. It takes a moment at either end. */
function lowered(reloadTicks: number): number {
  const done = 1 - reloadTicks / RIFLE.reloadTicks;
  return reloadTicks === 0 ? 0 : MathUtils.smoothstep(Math.min(done, 1 - done), 0, 0.18);
}
