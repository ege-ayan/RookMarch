import { type ThrownWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Position } from "@rookmarch/shared/movement/collision";
import { BOONS, type Boon } from "@rookmarch/shared/night/boons";
import { TOY_KINDS, ToyKind } from "@rookmarch/shared/night/night-state";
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

/** What somebody has thrown that goes on for a while. */
export type ShownToy = { kind: ToyKind; place: Position };

const TOY_WEAPONS: Readonly<Record<ToyKind, ThrownWeapon>> = {
  [ToyKind.alarmClock]: Weapon.alarmClock,
  [ToyKind.snowGlobe]: Weapon.snowGlobe,
};

const CAPACITY = 12;
const GIFT = { voxelMetres: 0.045, height: 0.9, bob: 0.1, radiansPerSecond: 2 } as const;
/** So long before it is gone it begins to flicker. */
const FLICKERS_SECONDS = 6;
/** They are larger on the ground than in a hand, so that they can be found. */
const TOY_SCALE = WEAPON_VOXEL_METRES * 1.6;
const GIFT_LIGHT = shining(new Color("#ffffff").multiplyScalar(1.15));
const PLAIN = new Color("#ffffff");

/** Draws what lies about at night: what the dead have left, and toys that people have thrown. */
export class TrinketsView {
  readonly group = new Group();
  readonly #material: ShaderMaterial;
  readonly #gifts = new Map<Boon, InstancedMesh>();
  readonly #toys = new Map<ToyKind, InstancedMesh>();
  readonly #placed = new Object3D();
  #age = 0;

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze);
    for (const boon of BOONS) {
      this.#gifts.set(boon, this.#mesh(GIFT_MODELS[boon]));
    }
    for (const kind of TOY_KINDS) {
      this.#toys.set(kind, this.#mesh(thrownModel(TOY_WEAPONS[kind], Team.allies)));
    }
    this.show([], [], 0);
  }

  /** Shows exactly these. */
  show(gifts: readonly ShownGift[], toys: readonly ShownToy[], seconds: number): void {
    this.#age += seconds;
    for (const mesh of [...this.#gifts.values(), ...this.#toys.values()]) {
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
    for (const { kind, place } of toys) {
      const mesh = this.#toys.get(kind);
      if (mesh !== undefined) {
        this.#play(kind, place);
        this.#add(mesh, PLAIN);
      }
    }
    for (const mesh of [...this.#gifts.values(), ...this.#toys.values()]) {
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor !== null) {
        mesh.instanceColor.needsUpdate = true;
      }
    }
  }

  dispose(): void {
    for (const mesh of [...this.#gifts.values(), ...this.#toys.values()]) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.#material.dispose();
  }

  /** A clock jumps about as it rings. A globe rises over its own blizzard and spins. */
  #play(kind: ToyKind, [x, y, z]: Position): void {
    this.#placed.scale.setScalar(TOY_SCALE);
    switch (kind) {
      case ToyKind.alarmClock:
        this.#placed.position.set(x, y + 0.03 + Math.abs(Math.sin(this.#age * 38)) * 0.05, z);
        this.#placed.rotation.set(0, x + z, Math.sin(this.#age * 57) * 0.2);
        break;
      case ToyKind.snowGlobe:
        this.#placed.position.set(x, y + 0.7 + Math.sin(this.#age * 5) * 0.1, z);
        this.#placed.rotation.set(0.3, this.#age * 11, 0);
        break;
    }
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
