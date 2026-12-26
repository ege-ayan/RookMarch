import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerPose } from "@rookmarch/shared/protocol/server-message";
import { MAX_PLAYERS } from "@rookmarch/shared/rules";
import { Group, InstancedMesh } from "three";

import type { Haze } from "../finish.ts";
import { partGeometry } from "./part-geometry.ts";
import { soldierMaterial } from "./soldier-material.ts";
import { SOLDIER_PARTS } from "./soldier-model.ts";
import { type Gait, SoldierRig } from "./soldier-rig.ts";

const PARTS_PER_SOLDIER = 2;
const STRIDE_RADIANS_PER_METRE = 3.2;

/** Metres per second at which the legs swing fully. */
const FULL_EFFORT_SPEED = 5;
/** How quickly the swing follows a change of speed: this share is left after a second. */
const EASING_LEFT_PER_SECOND = 1e-4;

type Walker = { feet: Position; gait: Gait };

/** Draws all soldiers, each kind of body part in one call. */
export class SoldiersView {
  readonly group = new Group();
  readonly #rig = new SoldierRig();
  readonly #material;
  readonly #meshes;
  #walkers = new Map<number, Walker>();

  constructor(haze: Haze) {
    this.#material = soldierMaterial(haze);
    const meshOf = (part: keyof typeof SOLDIER_PARTS): InstancedMesh => {
      const mesh = new InstancedMesh(
        partGeometry(SOLDIER_PARTS[part]),
        this.#material,
        MAX_PLAYERS * PARTS_PER_SOLDIER,
      );
      // Its bounds would have to be worked out anew every frame.
      mesh.frustumCulled = false;
      this.group.add(mesh);
      return mesh;
    };
    this.#meshes = {
      head: meshOf("head"),
      torso: meshOf("torso"),
      arm: meshOf("arm"),
      thigh: meshOf("thigh"),
      shin: meshOf("shin"),
    };
  }

  /** Shows exactly these soldiers from the next frame on, `seconds` after the last one. */
  show(poses: readonly PlayerPose[], seconds: number): void {
    for (const mesh of Object.values(this.#meshes)) {
      mesh.count = 0;
      mesh.instanceMatrix.needsUpdate = true;
    }
    const walkers = new Map<number, Walker>();
    for (const pose of poses) {
      const gait = nextGait(this.#walkers.get(pose.id), pose.feet, seconds);
      walkers.set(pose.id, { feet: pose.feet, gait });
      this.#rig.pose(pose, gait, (part, at) => {
        const mesh = this.#meshes[part];
        mesh.setMatrixAt(mesh.count, at);
        mesh.count += 1;
      });
    }
    this.#walkers = walkers;
  }

  dispose(): void {
    for (const mesh of Object.values(this.#meshes)) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.#material.dispose();
  }
}

function nextGait(walker: Walker | undefined, feet: Position, seconds: number): Gait {
  if (walker === undefined || seconds <= 0) {
    return walker?.gait ?? { phase: 0, effort: 0 };
  }
  const { gait } = walker;
  const metres = Math.hypot(feet[0] - walker.feet[0], feet[2] - walker.feet[2]);
  const effort = Math.min(1, metres / seconds / FULL_EFFORT_SPEED);
  return {
    phase: gait.phase + metres * STRIDE_RADIANS_PER_METRE,
    effort: gait.effort + (effort - gait.effort) * (1 - EASING_LEFT_PER_SECOND ** seconds),
  };
}
