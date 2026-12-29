import { SMOKE } from "@rookmarch/shared/combat/smoke";
import type { Position } from "@rookmarch/shared/movement/collision";
import { Color, DoubleSide, InstancedMesh, MathUtils, Object3D, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { modelGeometry } from "../solid/box-model.ts";
import { solidMaterial } from "../solid/solid-material.ts";

/**
 * A cloud of smoke around its middle. `age` and `seconds`, which it lasts, are in seconds. `isSignal` is for the red
 * smoke that aircraft look for.
 */
export type SmokeCloud = { middle: Position; age: number; seconds: number; isSignal: boolean };

const MOST_CLOUDS = 12;
const PUFFS = 90;
/** How long a cloud grows, and how long it thins out at its end, in seconds. */
const GROWING_SECONDS = 1.4;
const THINNING_SECONDS = 2.5;
const GREYS = ["#c9c6b8", "#b7b4a7", "#d6d3c6", "#a8a598"].map((color) => new Color(color));

const REDS = ["#c2402e", "#a83224", "#d65a40", "#92291e"].map((color) => new Color(color));

type Puff = { offset: Position; size: number; color: Color; red: Color; pace: number };

/** Evenly spread over a ball that is flat below. Every cloud is made of the same puffs. */
const CLOUD: readonly Puff[] = Array.from({ length: PUFFS }, (_, index) => {
  const height = 1 - (2 * (index + 0.5)) / PUFFS;
  const turn = index * Math.PI * (3 - Math.sqrt(5));
  const away = SMOKE.metres * 0.86 * Math.cbrt(((index * 7) % PUFFS) / PUFFS + 0.05);
  const around = Math.sqrt(1 - height ** 2);
  return {
    offset: [Math.cos(turn) * around * away, height * away * 0.7, Math.sin(turn) * around * away],
    size: 1.7 + ((index * 5) % 9) * 0.13,
    color: GREYS[index % GREYS.length] ?? new Color(),
    red: REDS[index % REDS.length] ?? new Color(),
    pace: 0.05 + ((index * 3) % 7) * 0.02,
  };
});

/** Draws clouds of smoke as dense heaps of cubes that swell and sink. */
export class SmokeView {
  readonly mesh: InstancedMesh;
  readonly #material: ShaderMaterial;
  readonly #placed = new Object3D();

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze);
    // Whoever stands in the smoke sees it from inside.
    this.#material.side = DoubleSide;
    const cube = modelGeometry([{ from: [-0.5, -0.5, -0.5], to: [0.5, 0.5, 0.5], color: "#ffffff" }]);
    this.mesh = new InstancedMesh(cube, this.#material, MOST_CLOUDS * PUFFS);
    this.mesh.setColorAt(0, new Color());
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
  }

  /** Shows exactly these clouds. */
  show(clouds: readonly SmokeCloud[]): void {
    this.mesh.count = 0;
    for (const cloud of clouds.slice(-MOST_CLOUDS)) {
      this.#add(cloud);
    }
    this.mesh.visible = this.mesh.count > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor !== null) {
      this.mesh.instanceColor.needsUpdate = true;
    }
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.dispose();
    this.#material.dispose();
  }

  #add({ middle: [x, y, z], age, seconds, isSignal }: SmokeCloud): void {
    const grown = 1 - (1 - Math.min(1, age / GROWING_SECONDS)) ** 3;
    const left = MathUtils.clamp((seconds - age) / THINNING_SECONDS, 0, 1);
    for (const { offset, size, color, red, pace } of CLOUD) {
      const swell = Math.sin(age * pace * 9 + offset[0] * 3);
      this.#placed.position.set(x + offset[0] * grown, y + offset[1] * grown + swell * 0.12, z + offset[2] * grown);
      this.#placed.scale.setScalar(size * (0.3 + grown * 0.7) * left * (1 + swell * 0.07));
      this.#placed.updateMatrix();
      this.mesh.setMatrixAt(this.mesh.count, this.#placed.matrix);
      this.mesh.setColorAt(this.mesh.count, isSignal ? red : color);
      this.mesh.count += 1;
    }
  }
}
