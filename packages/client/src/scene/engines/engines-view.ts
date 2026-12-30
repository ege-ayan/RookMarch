import type { Position } from "@rookmarch/shared/movement/collision";
import { EngineKind, EngineStatus } from "@rookmarch/shared/night/engines";
import { Color, Group, InstancedMesh, Matrix4, Object3D, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { type ModelBox, modelGeometry } from "../solid/box-model.ts";
import { solidMaterial } from "../solid/solid-material.ts";
import { CHANDELIER, ENGINE_MODELS, GUNNER_HEAD, trapModel } from "./engine-models.ts";

/** In metres. All of it stands on the ground beneath. */
export type ShownReach = { middle: Position; width: number; depth: number };

export type ShownEngine = {
  kind: EngineKind;
  place: Position;
  yaw: number;
  /** Where it bites, null for what does not. */
  reach: ShownReach | null;
  status: EngineStatus;
  /** Which way it looks, for what turns by itself. */
  aim: number;
};

const VOXEL_METRES = 0.1;
/** The height at which the head of the Clockwork Gunner sits. */
const NECK_METRES = 1.3;
/** How high a chandelier hangs over the floor, in metres, and how it comes down and goes up again. */
export const HANGS_METRES = 5.6;
const FALLS = { lies: 0.8, gravity: 16, risesPerSecond: 1.6 } as const;
/** Of machines of the same kind there are never more. */
const MOST = 8;
const DIM = new Color("#7d7d7d");
const BRIGHT = new Color("#ffffff");

/** Draws the machines of a night, and what they have laid out on the ground. */
export class EnginesView {
  readonly group = new Group();
  readonly #material: ShaderMaterial;
  readonly #placed = new Object3D();
  readonly #part = new Object3D();
  readonly #matrix = new Matrix4();
  /** The machines and the traps, in the order in which they are shown. */
  #bodies: InstancedMesh[] = [];
  #traps: InstancedMesh[] = [];
  readonly #chandeliers: InstancedMesh;
  readonly #heads: InstancedMesh;
  /** How high each chandelier hangs and how fast it falls, by its place in the list. */
  readonly #hanging = new Map<number, { metres: number; speed: number }>();

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze);
    this.#chandeliers = this.#many(CHANDELIER, MOST);
    this.#heads = this.#many(GUNNER_HEAD, MOST);
    this.#placed.rotation.order = "YXZ";
  }

  /** Shows exactly these. Only what they do may change without costing anything. */
  show(engines: readonly ShownEngine[], seconds: number): void {
    if (engines.length !== this.#bodies.length) {
      this.#build(engines);
    }
    this.#chandeliers.count = 0;
    this.#heads.count = 0;
    for (const [index, engine] of engines.entries()) {
      const isAwake = engine.status !== EngineStatus.dead && engine.status !== EngineStatus.rests;
      this.#bodies[index]?.setColorAt(0, isAwake ? BRIGHT : DIM);
      const colors = this.#bodies[index]?.instanceColor;
      if (colors !== undefined && colors !== null) {
        colors.needsUpdate = true;
      }
      this.#move(engine, index, seconds);
    }
    for (const mesh of [this.#chandeliers, this.#heads]) {
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  dispose(): void {
    this.#clear();
    for (const mesh of [this.#chandeliers, this.#heads]) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.#material.dispose();
  }

  #move({ kind, place, aim, reach, status }: ShownEngine, index: number, seconds: number): void {
    if (kind === EngineKind.gunner) {
      this.#placed.position.set(place[0], place[1] + NECK_METRES, place[2]);
      this.#placed.rotation.set(status === EngineStatus.works ? 0 : -0.35, aim, 0);
      this.#add(this.#heads);
    }
    if (kind === EngineKind.chandelier && reach !== null) {
      const [x, y, z] = reach.middle;
      const metres = this.#hang(index, status === EngineStatus.rests, seconds);
      this.#placed.position.set(x, y + metres, z);
      // It lies crooked, and hangs still.
      this.#placed.rotation.set(0.22 * (1 - Math.min(1, (metres - FALLS.lies) * 2)), 0.3, 0);
      this.#add(this.#chandeliers);
    }
  }

  /** How high a chandelier is now, in metres. While it rests it has fallen, and is pulled up once that is over. */
  #hang(index: number, hasFallen: boolean, seconds: number): number {
    const last = this.#hanging.get(index) ?? { metres: hasFallen ? FALLS.lies : HANGS_METRES, speed: 0 };
    const speed = hasFallen ? last.speed + FALLS.gravity * seconds : 0;
    const metres = hasFallen
      ? Math.max(FALLS.lies, last.metres - speed * seconds)
      : Math.min(HANGS_METRES, last.metres + FALLS.risesPerSecond * seconds);
    this.#hanging.set(index, { metres, speed });
    return metres;
  }

  #add(mesh: InstancedMesh): void {
    if (mesh.count < mesh.instanceMatrix.count) {
      this.#placed.scale.setScalar(VOXEL_METRES);
      this.#placed.updateMatrix();
      mesh.setMatrixAt(mesh.count, this.#placed.matrix);
      mesh.count += 1;
    }
  }

  #build(engines: readonly ShownEngine[]): void {
    this.#clear();
    this.#bodies = engines.map(({ kind, place, yaw }) => this.#one(ENGINE_MODELS[kind], place, yaw));
    this.#traps = engines.flatMap(({ kind, reach }) => {
      const model = reach === null ? [] : trapModel(kind, reach.width / VOXEL_METRES, reach.depth / VOXEL_METRES);
      return reach === null || model.length === 0 ? [] : [this.#one(model, reach.middle, 0)];
    });
  }

  #one(model: readonly ModelBox[], place: Position, yaw: number): InstancedMesh {
    const mesh = new InstancedMesh(modelGeometry(model), this.#material, 1);
    this.#part.position.set(...place);
    this.#part.rotation.y = yaw;
    this.#part.scale.setScalar(VOXEL_METRES);
    this.#part.updateMatrix();
    mesh.setMatrixAt(0, this.#matrix.copy(this.#part.matrix));
    mesh.setColorAt(0, BRIGHT);
    mesh.computeBoundingSphere();
    this.group.add(mesh);
    return mesh;
  }

  #many(model: readonly ModelBox[], capacity: number): InstancedMesh {
    const mesh = new InstancedMesh(modelGeometry(model), this.#material, capacity);
    mesh.count = 0;
    mesh.frustumCulled = false;
    this.group.add(mesh);
    return mesh;
  }

  #clear(): void {
    for (const mesh of [...this.#bodies, ...this.#traps]) {
      this.group.remove(mesh);
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.#bodies = [];
    this.#traps = [];
    this.#hanging.clear();
  }
}
