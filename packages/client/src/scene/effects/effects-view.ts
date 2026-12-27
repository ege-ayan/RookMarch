import type { Position } from "@rookmarch/shared/movement/collision";
import { Color, InstancedMesh, Object3D } from "three";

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
  /** Fire is seen at night by its own light. */
  shines?: boolean;
};

/** What the streak of something looks like: dark metal, or burning powder in one of its colours. */
export const Glow = { none: 0, warm: 1, green: 2 } as const;
export type Glow = (typeof Glow)[keyof typeof Glow];

/** Something quick, drawn as a line along its way. Sizes are in metres. */
export type Streak = {
  place: Position;
  yaw: number;
  pitch: number;
  width: number;
  length: number;
  glow: Glow;
};

type Speck = {
  place: Position;
  velocity: Position;
  color: Color;
  size: number;
  age: number;
  seconds: number;
  gravity: number;
};

const CAPACITY = 4096;
const GRAVITY = 9.81;
const WHITE = new Color("#ffffff");
const GLOWS: Readonly<Record<Glow, Color>> = {
  [Glow.none]: new Color("#33362b"),
  [Glow.warm]: shining(new Color("#ffe2a0").multiplyScalar(1.6)),
  [Glow.green]: shining(new Color("#4dff5a").multiplyScalar(2)),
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

  burst({ place, towards, color, count, size, speed, seconds, gravity = GRAVITY, shines = false }: Burst): void {
    const stray = (): number => (Math.random() - 0.5) * 1.4;
    for (let index = 0; index < count; index += 1) {
      const pace = speed * (0.4 + Math.random() * 0.6);
      const shade = new Color(color).multiplyScalar(0.75 + Math.random() * 0.5);
      this.#specks.push({
        place,
        velocity: [(towards[0] + stray()) * pace, (towards[1] + stray()) * pace, (towards[2] + stray()) * pace],
        color: shines ? shining(shade) : shade,
        size: size * (0.6 + Math.random() * 0.8),
        age: 0,
        seconds: seconds * (0.6 + Math.random() * 0.4),
        gravity,
      });
    }
  }

  /** Shows the specks `seconds` after the last frame, and exactly these streaks. */
  show(streaks: readonly Streak[], seconds: number): void {
    this.#specks = this.#specks.map((speck) => aged(speck, seconds)).filter((speck) => speck.age < speck.seconds);
    this.mesh.count = 0;
    for (const { place, color, size, age, seconds: life } of this.#specks) {
      this.#placed.rotation.set(age * 9, age * 7, 0);
      this.#placed.scale.setScalar(size * (1 - age / life));
      this.#add(place, color);
    }
    for (const { place, yaw, pitch, width, length, glow } of streaks) {
      this.#placed.rotation.set(pitch, yaw, 0);
      this.#placed.scale.set(width, width, length);
      this.#add(place, GLOWS[glow]);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor !== null) {
      this.mesh.instanceColor.needsUpdate = true;
    }
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.dispose();
  }

  #add(place: Position, color: Color): void {
    if (this.mesh.count < CAPACITY) {
      this.#placed.position.set(...place);
      this.#placed.updateMatrix();
      this.mesh.setMatrixAt(this.mesh.count, this.#placed.matrix);
      this.mesh.setColorAt(this.mesh.count, color);
      this.mesh.count += 1;
    }
  }
}

function aged(speck: Speck, seconds: number): Speck {
  const [x, y, z] = speck.place;
  const [velocityX, velocityY, velocityZ] = speck.velocity;
  return {
    ...speck,
    place: [x + velocityX * seconds, y + velocityY * seconds, z + velocityZ * seconds],
    velocity: [velocityX, velocityY - speck.gravity * seconds, velocityZ],
    age: speck.age + seconds,
  };
}
