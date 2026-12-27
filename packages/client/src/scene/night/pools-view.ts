import type { Position } from "@rookmarch/shared/movement/collision";
import { POOL_METRES } from "@rookmarch/shared/night/zombie-kinds";
import { Color, InstancedMesh, Object3D } from "three";

import type { Haze } from "../finish.ts";
import { modelGeometry } from "../solid/box-model.ts";
import { shining, solidMaterial } from "../solid/solid-material.ts";

const PATCHES = 90;
const MOST_POOLS = 8;
const COLORS = ["#41701f", "#4c7a24", "#396320", "#5b8a2a"].map((color) => shining(new Color(color)));
/** Radians. Each patch lies this much further round than the last one, so that they never form a pattern. */
const GOLDEN_TURN = 2.399_963;

/** What the drowned leave on the ground, as flat patches that glow a little. */
export class PoolsView {
  readonly mesh: InstancedMesh;
  readonly #patch = new Object3D();

  constructor(haze: Haze) {
    const flat = modelGeometry([{ from: [-0.5, 0, -0.5], to: [0.5, 0.05, 0.5], color: "#ffffff" }]);
    this.mesh = new InstancedMesh(flat, solidMaterial(haze), PATCHES * MOST_POOLS);
    this.mesh.setColorAt(0, new Color());
    this.mesh.frustumCulled = false;
    this.show([]);
  }

  /** Shows exactly these. */
  show(places: readonly Position[]): void {
    let count = 0;
    for (const place of places.slice(0, MOST_POOLS)) {
      for (let index = 0; index < PATCHES; index += 1) {
        this.#lay(place, index, count);
        count += 1;
      }
    }
    this.mesh.count = count;
    this.mesh.visible = count > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor !== null) {
      this.mesh.instanceColor.needsUpdate = true;
    }
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.dispose();
    if (!Array.isArray(this.mesh.material)) {
      this.mesh.material.dispose();
    }
  }

  #lay([x, y, z]: Position, index: number, at: number): void {
    const away = POOL_METRES * Math.sqrt((index + 0.5) / PATCHES);
    const turn = index * GOLDEN_TURN + x + z;
    const size = 0.72 - (0.45 * away) / POOL_METRES;
    // Each a little higher than the last, or they would flicker where they overlap.
    this.#patch.position.set(x + Math.cos(turn) * away, y + 0.01 + index * 0.0008, z + Math.sin(turn) * away);
    this.#patch.scale.set(size, 1, size);
    this.#patch.updateMatrix();
    this.mesh.setMatrixAt(at, this.#patch.matrix);
    const color = COLORS[index % COLORS.length];
    if (color !== undefined) {
      this.mesh.setColorAt(at, color);
    }
  }
}
