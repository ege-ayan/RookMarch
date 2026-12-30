import type { Position } from "@rookmarch/shared/movement/collision";
import { Color, Group, InstancedMesh, type Matrix4, Object3D, type ShaderMaterial } from "three";

import type { Haze } from "../scene/finish.ts";
import { SOLDIER_VOXEL_METRES } from "../scene/soldiers/soldier-model.ts";
import { modelGeometry, type Solid } from "../scene/solid/box-model.ts";
import { shining, solidMaterial } from "../scene/solid/solid-material.ts";
import { FIGURES, ROLES, type Role } from "./figure-models.ts";
import { FigureRig, type ShownFigure } from "./figure-rig.ts";
import { FILM_PROPS, FilmProp, GLOWING } from "./film-props.ts";

/** Something that lies or stands about, or is held by somebody. */
export type ShownProp = { prop: FilmProp; place: Position; yaw?: number; pitch?: number; roll?: number; size?: number };
/** Something that goes wherever a head goes, in voxels from the neck. */
export type WornProp = { prop: FilmProp; off: Position; turn?: Position };

export type CastMember = ShownFigure & { role: Role; wears: readonly WornProp[] };

const HEAD = "head";
const COPIES = 72;
const PLAIN = new Color("#ffffff");
const GLOW = shining(new Color("#ffc25a").multiplyScalar(1.7));

/** The people of the film and their things, in the light of the world around them. */
export class FilmView {
  readonly group = new Group();
  readonly #material: ShaderMaterial;
  readonly #meshes = new Map<string, InstancedMesh>();
  readonly #rig = new FigureRig();
  readonly #loose = new Object3D();

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze);
    for (const role of ROLES) {
      for (const [part, solids] of Object.entries(FIGURES[role])) {
        this.#addMesh(`${role} ${part}`, solids, 2);
      }
    }
    for (const prop of Object.values(FilmProp)) {
      this.#addMesh(prop, FILM_PROPS[prop], COPIES);
    }
  }

  show(cast: readonly CastMember[], props: readonly ShownProp[]): void {
    for (const mesh of this.#meshes.values()) {
      mesh.count = 0;
    }
    for (const member of cast) {
      this.#rig.pose(member, (part, at) => {
        this.#add(`${member.role} ${part}`, at, PLAIN);
        for (const worn of part === HEAD ? member.wears : []) {
          this.#wear(worn, at);
        }
      });
    }
    for (const { prop, place, yaw = 0, pitch = 0, roll = 0, size = 1 } of props) {
      this.#loose.rotation.set(pitch, yaw, roll, "YXZ");
      this.#loose.position.set(...place);
      this.#loose.scale.setScalar(SOLDIER_VOXEL_METRES * size);
      this.#loose.updateMatrix();
      this.#add(prop, this.#loose.matrix, GLOWING.has(prop) ? GLOW : PLAIN);
    }
    for (const mesh of this.#meshes.values()) {
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor !== null) {
        mesh.instanceColor.needsUpdate = true;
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

  #wear({ prop, off, turn = [0, 0, 0] }: WornProp, at: Matrix4): void {
    this.#loose.rotation.set(...turn);
    this.#loose.position.set(...off);
    this.#loose.scale.setScalar(1);
    this.#loose.updateMatrix();
    this.#add(prop, this.#loose.matrixWorld.multiplyMatrices(at, this.#loose.matrix), PLAIN);
  }

  #add(name: string, at: Matrix4, tint: Color): void {
    const mesh = this.#meshes.get(name);
    if (mesh !== undefined && mesh.count < mesh.instanceMatrix.count) {
      mesh.setMatrixAt(mesh.count, at);
      mesh.setColorAt(mesh.count, tint);
      mesh.count += 1;
    }
  }

  #addMesh(name: string, solids: readonly Solid[], copies: number): void {
    const mesh = new InstancedMesh(modelGeometry(solids), this.#material, copies);
    mesh.setColorAt(0, PLAIN);
    // Its bounds would have to be worked out anew every frame.
    mesh.frustumCulled = false;
    this.group.add(mesh);
    this.#meshes.set(name, mesh);
  }
}
