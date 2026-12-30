import type { Position } from "@rookmarch/shared/movement/collision";
import { Color, InstancedMesh, Object3D, Vector3 } from "three";

import type { Haze } from "../finish.ts";
import { modelGeometry } from "../solid/box-model.ts";
import { shining, solidMaterial } from "../solid/solid-material.ts";

/** Little cubes that fly apart. */
export type Burst = {
  place: Position;
  /** The way most of them fly. */
  towards: Position;
  color: string;
  count: number;
  /** Metres. */
  size: number;
  /** Metres per second. */
  speed: number;
  seconds: number;
  /** Metres per second, per second, downwards. Smoke rises, with less than nothing. */
  gravity?: number;
  /** What all of them come from moves on like this, in metres per second. */
  drift?: Position;
  /** Fire is seen at night by its own light. */
  shines?: boolean;
};

/** What the streak of something looks like: dark metal, or burning powder in one of its colours. */
export const Glow = {
  none: 0,
  warm: 1,
  green: 2,
  fire: 3,
  lightning: 4,
  frost: 5,
  moon: 6,
  honey: 7,
  steel: 8,
} as const;
export type Glow = (typeof Glow)[keyof typeof Glow];

/** Something quick, drawn as a line along its way that ends at `place`. Sizes are in metres. */
export type Streak = {
  place: Position;
  yaw: number;
  pitch: number;
  width: number;
  length: number;
  glow: Glow;
};

type Speck = {
  place: Vector3;
  velocity: Vector3;
  color: Color;
  size: number;
  age: number;
  seconds: number;
  gravity: number;
};

const CAPACITY = 8192;
const GRAVITY = 9.81;
/** Whatever falls faster than this, in metres per second, per second, is stopped by the ground. */
const HEAVY = 5;
const BOUNCE = 0.35;
const LANDING = new Vector3();
const WHITE = new Color("#ffffff");
const GLOWS: Readonly<Record<Glow, Color>> = {
  [Glow.none]: new Color("#33362b"),
  [Glow.warm]: shining(new Color("#ffe2a0").multiplyScalar(1.6)),
  [Glow.green]: shining(new Color("#4dff5a").multiplyScalar(2)),
  [Glow.fire]: shining(new Color("#ff7a26").multiplyScalar(1.9)),
  [Glow.lightning]: shining(new Color("#8fd4ff").multiplyScalar(2.2)),
  [Glow.frost]: shining(new Color("#c9ecf6").multiplyScalar(1.1)),
  [Glow.moon]: shining(new Color("#e8f0ff").multiplyScalar(2)),
  [Glow.honey]: new Color("#c98f1e"),
  [Glow.steel]: new Color("#a9b2b5"),
};

/** Short-lived things: specks of whatever was hit, muzzle flashes and the streaks of bullets. */
export class EffectsView {
  readonly mesh: InstancedMesh;
  readonly #placed = new Object3D();
  #specks: Speck[] = [];

  constructor(haze: Haze) {
    const cube = modelGeometry([{ from: [-0.5, -0.5, -0.5], to: [0.5, 0.5, 0.5], color: "#ffffff" }]);
    this.mesh = new InstancedMesh(cube, solidMaterial(haze), CAPACITY);
    this.mesh.setColorAt(0, WHITE);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.#placed.rotation.order = "YXZ";
  }

  burst(burst: Burst): void {
    const { place, towards, color, count, size, speed, seconds } = burst;
    const { gravity = GRAVITY, drift = [0, 0, 0], shines = false } = burst;
    const stray = (): number => (Math.random() - 0.5) * 1.4;
    for (let index = 0; index < count; index += 1) {
      const pace = speed * (0.4 + Math.random() * 0.6);
      const shade = new Color(color).multiplyScalar(0.75 + Math.random() * 0.5);
      this.#specks.push({
        place: new Vector3(...place),
        velocity: new Vector3(towards[0] + stray(), towards[1] + stray(), towards[2] + stray())
          .multiplyScalar(pace)
          .add(new Vector3(...drift)),
        color: shines ? shining(shade) : shade,
        size: size * (0.6 + Math.random() * 0.8),
        age: 0,
        seconds: seconds * (0.6 + Math.random() * 0.4),
        gravity,
      });
    }
  }

  /**
   * Shows the specks `seconds` after the last frame, and exactly these streaks. Heavy specks come to rest where
   * `isSolid` is true.
   */
  show(streaks: readonly Streak[], isSolid: (place: Vector3) => boolean, seconds: number): void {
    for (const speck of this.#specks) {
      fly(speck, isSolid, seconds);
    }
    this.#specks = this.#specks.filter(({ age, seconds: life }) => age < life);
    this.mesh.count = 0;
    for (const { place, color, size, age, seconds: life } of this.#specks) {
      this.#placed.rotation.set(age * 9, age * 7, 0);
      this.#placed.scale.setScalar(size * (1 - age / life));
      this.#placed.position.copy(place);
      this.#add(color);
    }
    for (const { place, yaw, pitch, width, length, glow } of streaks) {
      this.#placed.rotation.set(pitch, yaw, 0);
      this.#placed.scale.set(width, width, length);
      this.#placed.position.set(...place);
      this.#placed.translateZ(length / 2);
      this.#add(GLOWS[glow]);
    }
    for (const attribute of [this.mesh.instanceMatrix, this.mesh.instanceColor]) {
      if (attribute !== null && this.mesh.count > 0) {
        // The rest of so much memory need not travel to the graphics card in every frame.
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(0, this.mesh.count * attribute.itemSize);
        attribute.needsUpdate = true;
      }
    }
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.dispose();
  }

  #add(color: Color): void {
    if (this.mesh.count < CAPACITY) {
      this.#placed.updateMatrix();
      this.mesh.setMatrixAt(this.mesh.count, this.#placed.matrix);
      this.mesh.setColorAt(this.mesh.count, color);
      this.mesh.count += 1;
    }
  }
}

/** Moves a speck on, which bounces off the ground a little until it lies still. */
function fly(speck: Speck, isSolid: (place: Vector3) => boolean, seconds: number): void {
  const { place, velocity, gravity } = speck;
  speck.age += seconds;
  if (gravity >= HEAVY && velocity.y < 0) {
    LANDING.copy(place).addScaledVector(velocity, seconds);
    if (isSolid(LANDING)) {
      velocity.multiplyScalar(BOUNCE);
      velocity.y *= -1;
    }
  }
  place.addScaledVector(velocity, seconds);
  velocity.y -= gravity * seconds;
}
