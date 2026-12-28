import { Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Position } from "@rookmarch/shared/movement/collision";
import { BOONS, type Boon } from "@rookmarch/shared/night/boons";
import { Team } from "@rookmarch/shared/team";
import { Color, Group, InstancedMesh, Object3D, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { type ModelBox, modelGeometry } from "../solid/box-model.ts";
import { shining, solidMaterial } from "../solid/solid-material.ts";
import { thrownModel } from "../weapons/thrown-models.ts";
import { WEAPON_VOXEL_METRES } from "../weapons/weapon-models.ts";
import { GIFT_MODELS } from "./trinket-models.ts";

/** `secondsLeft` is how long it still lies there. */
export type ShownGift = { kind: Boon; place: Position; secondsLeft: number };

const CAPACITY = 12;
const GIFT = { voxelMetres: 0.045, height: 0.9, bob: 0.1, radiansPerSecond: 2 } as const;
/** So long before it is gone it begins to flicker. */
const FLICKERS_SECONDS = 6;
/** The clock is larger on the ground than in a hand, so that it can be found. */
const CLOCK_SCALE = WEAPON_VOXEL_METRES * 1.6;
const GIFT_LIGHT = shining(new Color("#ffffff").multiplyScalar(1.15));
const PLAIN = new Color("#ffffff");

/** Draws what lies about at night: what the dead have left, and clocks that ring. */
export class TrinketsView {
  readonly group = new Group();
  readonly #material: ShaderMaterial;
  readonly #gifts = new Map<Boon, InstancedMesh>();
  readonly #clocks: InstancedMesh;
  readonly #placed = new Object3D();
  #age = 0;

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze);
    for (const boon of BOONS) {
      this.#gifts.set(boon, this.#mesh(GIFT_MODELS[boon]));
    }
    this.#clocks = this.#mesh(thrownModel(Weapon.alarmClock, Team.allies));
    this.show([], [], 0);
  }

  /** Shows exactly these. */
  show(gifts: readonly ShownGift[], clocks: readonly Position[], seconds: number): void {
    this.#age += seconds;
    for (const mesh of [...this.#gifts.values(), this.#clocks]) {
      mesh.count = 0;
    }
    for (const { kind, place, secondsLeft } of gifts) {
      const isDark = secondsLeft < FLICKERS_SECONDS && this.#age % 0.4 < 0.16;
      const mesh = this.#gifts.get(kind);
      if (!isDark && mesh !== undefined) {
        const [x, y, z] = place;
        this.#placed.position.set(x, y + GIFT.height + Math.sin(this.#age * 2.4 + x) * GIFT.bob, z);
        this.#placed.rotation.set(0, this.#age * GIFT.radiansPerSecond, 0);
        this.#placed.scale.setScalar(GIFT.voxelMetres);
        this.#add(mesh, GIFT_LIGHT);
      }
    }
    for (const [x, y, z] of clocks) {
      // It jumps about as it rings.
      this.#placed.position.set(x, y + 0.03 + Math.abs(Math.sin(this.#age * 38)) * 0.05, z);
      this.#placed.rotation.set(0, x + z, Math.sin(this.#age * 57) * 0.2);
      this.#placed.scale.setScalar(CLOCK_SCALE);
      this.#add(this.#clocks, PLAIN);
    }
    for (const mesh of [...this.#gifts.values(), this.#clocks]) {
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor !== null) {
        mesh.instanceColor.needsUpdate = true;
      }
    }
  }

  dispose(): void {
    for (const mesh of [...this.#gifts.values(), this.#clocks]) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.#material.dispose();
  }

  #add(mesh: InstancedMesh, tint: Color): void {
    if (mesh.count < CAPACITY) {
      this.#placed.updateMatrix();
      mesh.setMatrixAt(mesh.count, this.#placed.matrix);
      mesh.setColorAt(mesh.count, tint);
      mesh.count += 1;
    }
  }

  #mesh(model: readonly ModelBox[]): InstancedMesh {
    const mesh = new InstancedMesh(modelGeometry(model), this.#material, CAPACITY);
    mesh.setColorAt(0, PLAIN);
    mesh.frustumCulled = false;
    this.group.add(mesh);
    return mesh;
  }
}
