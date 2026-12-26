import { ARSENAL, Weapon } from "@rookmarch/shared/combat/arsenal";
import { DRAW_TICKS, type HandWeapon } from "@rookmarch/shared/combat/soldier";
import { Group, InstancedMesh, MathUtils, type Object3D, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { type ModelBox, modelGeometry } from "../solid/box-model.ts";
import { solidMaterial } from "../solid/solid-material.ts";
import { LAUNCHER_MODEL, LAUNCHER_SIGHT } from "./launcher-model.ts";
import { RIFLE_MODEL, RIFLE_VOXEL_METRES, SIGHT_HEIGHT } from "./rifle-model.ts";

/** What the player does with the weapon in their hands. */
export type Handling = {
  weapon: HandWeapon;
  isAiming: boolean;
  reloadTicks: number;
  drawTicks: number;
  /** Metres per second along the ground, 0 in the air. */
  speed: number;
  isSprinting: boolean;
};

const IDLE: Handling = {
  weapon: Weapon.rifle,
  isAiming: false,
  reloadTicks: 0,
  drawTicks: 0,
  speed: 0,
  isSprinting: false,
};

const SLEEVE = "#6d6a45";
const SKIN = "#c99a74";

const RIFLE_HANDS: readonly ModelBox[] = [
  { from: [-1.6, -4.4, 0.5], to: [1.6, -1, 4], color: SKIN },
  { from: [-0.6, -9.5, 3], to: [3.8, -3.6, 9], color: SLEEVE },
  { from: [0.4, -15, 7], to: [5, -8, 17], color: SLEEVE },
  { from: [-2, -3, -24], to: [1.6, -0.6, -19], color: SKIN },
  { from: [-4.4, -7.6, -21], to: [0, -2.8, -14], color: SLEEVE },
  { from: [-6.6, -12, -15], to: [-1.8, -6.6, -4], color: SLEEVE },
];

const LAUNCHER_HANDS: readonly ModelBox[] = [
  { from: [-1.6, -4.4, -1.8], to: [1.6, -0.6, 1.8], color: SKIN },
  { from: [-1, -10, 0.6], to: [3.4, -3.8, 7], color: SLEEVE },
  { from: [-3, -1, -17], to: [2, 1.2, -13], color: SKIN },
  { from: [-6, -6, -15], to: [-1.4, -0.4, -9], color: SLEEVE },
];

type Place = { x: number; y: number; z: number };

/** How a weapon is held, in metres from the eyes: right, up and ahead. */
type Hold = { model: readonly ModelBox[]; hip: Place; aimed: Place };

const HOLDS: Readonly<Record<HandWeapon, Hold>> = {
  [Weapon.rifle]: {
    model: [...RIFLE_MODEL, ...RIFLE_HANDS],
    hip: { x: 0.15, y: -0.17, z: -0.34 },
    aimed: { x: 0, y: -SIGHT_HEIGHT * RIFLE_VOXEL_METRES, z: -0.33 },
  },
  [Weapon.launcher]: {
    model: [...LAUNCHER_MODEL, ...LAUNCHER_HANDS],
    hip: { x: 0.2, y: -0.2, z: -0.3 },
    aimed: {
      x: LAUNCHER_SIGHT.aside * RIFLE_VOXEL_METRES,
      y: -LAUNCHER_SIGHT.up * RIFLE_VOXEL_METRES,
      z: -0.24,
    },
  },
};

/** Carried across the chest, the muzzle to the left. Turns are in radians. */
const SPRINTING = { x: 0.1, y: -0.2, z: -0.36, pitch: -0.12, yaw: 0.95, roll: 0.3 } as const;

/** How quickly the weapon changes places, and rests after a shot: these shares are left after a second. */
const AIM_LEFT_PER_SECOND = 1e-7;
const SPRINT_LEFT_PER_SECOND = 1e-5;
const KICK_LEFT_PER_SECOND = 1e-5;

/** The weapon stays ready this long after a shot, even while running on. */
const READY_SECONDS = 0.5;
const STEPS_PER_METRE = 2.6;

/** The weapon as its holder sees it. */
export class HeldWeapon {
  /** Put this where the eyes are, turned the way they look. */
  readonly group = new Group();
  readonly #hands = new Group();
  readonly #material: ShaderMaterial;
  readonly #meshes: Readonly<Record<HandWeapon, InstancedMesh>>;
  #aim = 0;
  #sprint = 0;
  #kick = 0;
  #sinceShot = READY_SECONDS;
  #stride = 0;

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze);
    this.#meshes = {
      [Weapon.rifle]: this.#meshOf(HOLDS[Weapon.rifle].model),
      [Weapon.launcher]: this.#meshOf(HOLDS[Weapon.launcher].model),
    };
    this.#hands.scale.setScalar(RIFLE_VOXEL_METRES);
    this.group.add(this.#hands);
    this.group.visible = false;
  }

  /** From 0, held at the hip, to 1, held at the eye. */
  get aim(): number {
    return this.#aim;
  }

  /** From 0 to 1: how far the weapon is lowered for a sprint. */
  get sprint(): number {
    return this.#sprint;
  }

  /** Lets the weapon kick. It is up at once, whatever its holder was doing. */
  fire(): void {
    this.#kick = 1;
    this.#sprint = 0;
    this.#sinceShot = 0;
  }

  follow(eyes: Object3D): void {
    this.group.position.copy(eyes.position);
    this.group.quaternion.copy(eyes.quaternion);
  }

  /** Shows the weapon `seconds` after the last frame, or hides it for null. */
  show(handling: Handling | null, seconds: number): void {
    this.group.visible = handling !== null;
    const { weapon, isAiming, reloadTicks, drawTicks, speed, isSprinting } = handling ?? IDLE;
    this.#meshes[Weapon.rifle].visible = weapon === Weapon.rifle;
    this.#meshes[Weapon.launcher].visible = weapon === Weapon.launcher;
    this.#sinceShot += seconds;
    const isFree = reloadTicks === 0 && drawTicks === 0;
    const wantedAim = isAiming && isFree ? 1 : 0;
    this.#aim = wantedAim + (this.#aim - wantedAim) * AIM_LEFT_PER_SECOND ** seconds;
    const wantedSprint = isSprinting && isFree && this.#sinceShot >= READY_SECONDS ? 1 : 0;
    this.#sprint = wantedSprint + (this.#sprint - wantedSprint) * SPRINT_LEFT_PER_SECOND ** seconds;
    this.#kick *= KICK_LEFT_PER_SECOND ** seconds;
    this.#stride += speed * seconds * STEPS_PER_METRE;
    const sway = Math.min(1, speed / 6) * (1 - this.#aim * 0.9) * (1 + this.#sprint * 1.6);
    const [side, bounce] = [Math.sin(this.#stride) * sway, Math.abs(Math.cos(this.#stride)) * sway];
    // A weapon that is just being taken up comes from below.
    const dip = lowered(reloadTicks, ARSENAL[weapon].reloadTicks) + (drawTicks / DRAW_TICKS) * 2;
    const { hip, aimed } = HOLDS[weapon];
    const between = (axis: "x" | "y" | "z"): number =>
      MathUtils.lerp(MathUtils.lerp(hip[axis], SPRINTING[axis], this.#sprint), aimed[axis], this.#aim);
    this.#hands.position.set(
      between("x") + side * 0.012,
      between("y") - bounce * 0.012 - dip * 0.12,
      between("z") + this.#kick * 0.05,
    );
    this.#hands.rotation.set(
      this.#kick * 0.05 * (1.3 - this.#aim) + dip * 0.5 + this.#sprint * (SPRINTING.pitch - bounce * 0.03),
      dip * 0.35 + this.#sprint * (SPRINTING.yaw + side * 0.04),
      dip * 0.4 + this.#sprint * (SPRINTING.roll + side * 0.03),
    );
  }

  dispose(): void {
    for (const mesh of Object.values(this.#meshes)) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.#material.dispose();
  }

  #meshOf(model: readonly ModelBox[]): InstancedMesh {
    const mesh = new InstancedMesh(modelGeometry(model), this.#material, 1);
    mesh.setMatrixAt(0, mesh.matrix.identity());
    mesh.frustumCulled = false;
    this.#hands.add(mesh);
    return mesh;
  }
}

/** From 0 to 1: how far the weapon is lowered while reloading. It takes a moment at either end. */
function lowered(ticksLeft: number, allTicks: number): number {
  const done = 1 - ticksLeft / allTicks;
  return ticksLeft === 0 ? 0 : MathUtils.smoothstep(Math.min(done, 1 - done), 0, 0.18);
}
