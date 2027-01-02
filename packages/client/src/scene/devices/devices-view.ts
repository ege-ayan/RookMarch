import type { Position } from "@rookmarch/shared/movement/collision";
import { Group, InstancedMesh, Object3D, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { modelGeometry } from "../solid/box-model.ts";
import { solidMaterial } from "../solid/solid-material.ts";
import { Sun } from "../sun/sun.ts";
import { DEVICE_MODELS, DEVICE_VOXEL_METRES, DeviceShape } from "./device-models.ts";

/** Something that stands there. `height` is 1 for what is as good as new. */
export type ShownDevice = { shape: DeviceShape; place: Position; yaw: number; height: number };

/** People can set up fewer than this, and there are fewer boxes on any map. */
const CAPACITY = 32;

/** Draws what people have set up against the dead, and the boxes of parts that lie about. */
export class DevicesView {
  readonly group = new Group();
  readonly #material: ShaderMaterial;
  readonly #meshes: ReadonlyMap<DeviceShape, InstancedMesh>;
  readonly #placed = new Object3D();

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze);
    this.#meshes = new Map(Object.values(DeviceShape).map((shape) => [shape, this.#meshOf(shape)]));
  }

  /** Shows exactly these. */
  show(devices: readonly ShownDevice[]): void {
    for (const mesh of this.#meshes.values()) {
      mesh.count = 0;
    }
    for (const { shape, place, yaw, height } of devices) {
      const mesh = this.#meshes.get(shape);
      if (mesh !== undefined && mesh.count < CAPACITY) {
        this.#placed.position.set(...place);
        this.#placed.rotation.y = yaw;
        this.#placed.scale.set(DEVICE_VOXEL_METRES, DEVICE_VOXEL_METRES * height, DEVICE_VOXEL_METRES);
        this.#placed.updateMatrix();
        mesh.setMatrixAt(mesh.count, this.#placed.matrix);
        mesh.count += 1;
      }
    }
    for (const mesh of this.#meshes.values()) {
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = mesh.visible;
    }
  }

  dispose(): void {
    for (const mesh of this.#meshes.values()) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.#material.dispose();
  }

  #meshOf(shape: DeviceShape): InstancedMesh {
    const mesh = new InstancedMesh(modelGeometry(DEVICE_MODELS[shape]), this.#material, CAPACITY);
    // Its bounds would have to be worked out anew every time.
    mesh.frustumCulled = false;
    mesh.count = 0;
    Sun.castFrom(mesh);
    this.group.add(mesh);
    return mesh;
  }
}
