import type { Position } from "@rookmarch/shared/movement/collision";
import { PUDDLE_METRES, PuddleKind } from "@rookmarch/shared/night/puddles";
import { Color, InstancedMesh, Object3D } from "three";

import type { Haze } from "../finish.ts";
import { modelGeometry } from "../solid/box-model.ts";
import { shining, solidMaterial } from "../solid/solid-material.ts";

export type ShownPuddle = { kind: PuddleKind; place: Position };

const PATCHES = 90;
const MOST_POOLS = 18;

function lit(colors: readonly string[]): Color[] {
  return colors.map((color) => shining(new Color(color)));
}

const COLORS: Readonly<Record<PuddleKind, readonly Color[]>> = {
  [PuddleKind.bile]: lit(["#41701f", "#4c7a24", "#396320", "#5b8a2a"]),
  [PuddleKind.fire]: lit(["#a8330c", "#6b1d08", "#d9581a", "#2a1610", "#86260a"]),
  [PuddleKind.frost]: lit(["#6f9fb4", "#89b9cc", "#5c8aa0", "#a5cfde"]),
  // That of people burns brighter, so that nobody takes it for the other one.
  [PuddleKind.blaze]: lit(["#d9791a", "#a8480c", "#f0a838", "#3a2414", "#c9620f"]),
};
/** Radians. Each patch lies this much further round than the last one, so that they never form a pattern. */
const GOLDEN_TURN = 2.399_963;

/** What lies on the ground that nobody should walk through, as flat patches that glow a little. */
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

  /** Shows exactly these, or the last ones if there are too many. */
  show(puddles: readonly ShownPuddle[]): void {
    let count = 0;
    for (const puddle of puddles.slice(-MOST_POOLS)) {
      for (let index = 0; index < PATCHES; index += 1) {
        this.#lay(puddle, index, count);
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

  #lay({ kind, place: [x, y, z] }: ShownPuddle, index: number, at: number): void {
    const metres = PUDDLE_METRES[kind];
    const away = metres * Math.sqrt((index + 0.5) / PATCHES);
    const turn = index * GOLDEN_TURN + x + z;
    const size = 0.72 - (0.45 * away) / metres;
    // Each a little higher than the last, or they would flicker where they overlap.
    this.#patch.position.set(x + Math.cos(turn) * away, y + 0.01 + index * 0.0008, z + Math.sin(turn) * away);
    this.#patch.scale.set(size, 1, size);
    this.#patch.updateMatrix();
    this.mesh.setMatrixAt(at, this.#patch.matrix);
    const color = COLORS[kind][index % COLORS[kind].length];
    if (color !== undefined) {
      this.mesh.setColorAt(at, color);
    }
  }
}
