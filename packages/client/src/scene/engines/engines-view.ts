import type { Position } from "@rookmarch/shared/movement/collision";
import { EngineKind, EngineStatus } from "@rookmarch/shared/night/engines";
import { Color, Group, InstancedMesh, Matrix4, Object3D, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { type ModelBox, modelGeometry } from "../solid/box-model.ts";
import { solidMaterial } from "../solid/solid-material.ts";
import { ENGINE_MODELS, GUNNER_HEAD, SAW_BLADE, trapModel } from "./engine-models.ts";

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
/** Blades stand this far apart, and this high once they are up. */
const BLADES = { every: 1.1, up: 0.35, down: -1.1, risePerSecond: 3, radiansPerSecond: 24 } as const;
const MOST_BLADES = 60;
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
  readonly #blades: InstancedMesh;
  readonly #heads: InstancedMesh;
  /** How far the blades of each are up, from 0 to 1. */
  #raised: number[] = [];
  #age = 0;

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze);
    this.#blades = this.#many(SAW_BLADE, MOST_BLADES);
    this.#heads = this.#many(GUNNER_HEAD, 8);
    this.#placed.rotation.order = "YXZ";
  }

  /** Shows exactly these. Only what they do may change without costing anything. */
  show(engines: readonly ShownEngine[], seconds: number): void {
    if (engines.length !== this.#bodies.length) {
      this.#build(engines);
    }
    this.#age += seconds;
    this.#blades.count = 0;
    this.#heads.count = 0;
    for (const [index, engine] of engines.entries()) {
      const isAwake = engine.status !== EngineStatus.dead && engine.status !== EngineStatus.rests;
      this.#bodies[index]?.setColorAt(0, isAwake ? BRIGHT : DIM);
      const colors = this.#bodies[index]?.instanceColor;
      if (colors !== undefined && colors !== null) {
        colors.needsUpdate = true;
      }
      const share = BLADES.risePerSecond * seconds * (engine.status === EngineStatus.works ? 1 : -1);
      this.#raised[index] = Math.min(1, Math.max(0, (this.#raised[index] ?? 0) + share));
      this.#move(engine, this.#raised[index] ?? 0);
    }
    for (const mesh of [this.#blades, this.#heads]) {
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  dispose(): void {
    this.#clear();
    for (const mesh of [this.#blades, this.#heads]) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.#material.dispose();
  }

  #move({ kind, place, aim, reach, status }: ShownEngine, raised: number): void {
    if (kind === EngineKind.gunner) {
      this.#placed.position.set(place[0], place[1] + NECK_METRES, place[2]);
      this.#placed.rotation.set(status === EngineStatus.works ? 0 : -0.35, aim, 0);
      this.#add(this.#heads);
    }
    if (kind === EngineKind.saw && reach !== null && raised > 0) {
      this.#raise(reach, raised);
    }
  }

  #raise({ middle: [x, y, z], width, depth }: ShownReach, raised: number): void {
    const isWide = width >= depth;
    const length = Math.max(width, depth);
    const count = Math.max(1, Math.round(length / BLADES.every));
    const height = BLADES.down + (BLADES.up - BLADES.down) * raised;
    for (let index = 0; index < count; index += 1) {
      const along = ((index + 0.5) / count - 0.5) * length;
      this.#placed.position.set(x + (isWide ? along : 0), y + height, z + (isWide ? 0 : along));
      // They run across the way that they close.
      this.#placed.rotation.set(this.#age * BLADES.radiansPerSecond + index, isWide ? 0 : Math.PI / 2, 0);
      this.#add(this.#blades);
    }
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
    this.#raised = engines.map(() => 0);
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
  }
}
