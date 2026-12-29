import type { HandWeapon } from "@rookmarch/shared/combat/arsenal";
import { type DroppedWeapon, MOST_DROPPED } from "@rookmarch/shared/combat/dropped-weapons";
import { Color, Group, InstancedMesh, Object3D, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { modelGeometry } from "../solid/box-model.ts";
import { solidMaterial } from "../solid/solid-material.ts";
import { Sun } from "../sun/sun.ts";
import { WEAPON_MODELS, WEAPON_VOXEL_METRES } from "../weapons/weapon-models.ts";

/** Half as thick as most weapons are, in metres. */
const THICKNESS = 0.035;
/** They light up again and again, as nobody would see dark steel in the grass. */
const GLINT = { perSecond: 0.8, brightest: 1.6 } as const;

/** Draws the weapons on the ground, each on its side. */
export class DroppedView {
  readonly group = new Group();
  readonly #material: ShaderMaterial;
  readonly #meshes = new Map<HandWeapon, InstancedMesh>();
  readonly #placed = new Object3D();
  readonly #tint = new Color();
  #age = 0;

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze);
    this.#placed.scale.setScalar(WEAPON_VOXEL_METRES);
    this.#placed.rotation.order = "YXZ";
  }

  /** Shows exactly these. */
  show(weapons: readonly DroppedWeapon[], seconds: number): void {
    this.#age += seconds;
    const glint = Math.max(0, Math.sin(this.#age * GLINT.perSecond * 2 * Math.PI)) ** 4;
    this.#tint.setScalar(1 + GLINT.brightest * glint);
    for (const mesh of this.#meshes.values()) {
      mesh.count = 0;
    }
    for (const { weapon, place, yaw } of weapons) {
      const mesh = this.#meshes.get(weapon) ?? this.#add(weapon);
      this.#placed.position.set(place[0], place[1] + THICKNESS, place[2]);
      this.#placed.rotation.set(0, yaw, Math.PI / 2);
      this.#placed.updateMatrix();
      mesh.setMatrixAt(mesh.count, this.#placed.matrix);
      mesh.setColorAt(mesh.count, this.#tint);
      mesh.count += 1;
    }
    for (const mesh of this.#meshes.values()) {
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = mesh.visible;
      if (mesh.instanceColor !== null) {
        mesh.instanceColor.needsUpdate = mesh.visible;
      }
    }
  }

  dispose(): void {
    for (const mesh of this.#meshes.values()) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.#material.dispose();
  }

  #add(weapon: HandWeapon): InstancedMesh {
    const mesh = new InstancedMesh(modelGeometry(WEAPON_MODELS[weapon]), this.#material, MOST_DROPPED);
    // Its bounds would have to be worked out anew every time.
    mesh.frustumCulled = false;
    mesh.count = 0;
    Sun.castFrom(mesh);
    this.group.add(mesh);
    this.#meshes.set(weapon, mesh);
    return mesh;
  }
}
