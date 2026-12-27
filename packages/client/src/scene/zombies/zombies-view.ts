import type { Position } from "@rookmarch/shared/movement/collision";
import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { Color, Group, InstancedMesh, type Matrix4, Object3D, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { SOLDIER_VOXEL_METRES } from "../soldiers/soldier-model.ts";
import { type ModelBox, modelGeometry } from "../solid/box-model.ts";
import { shining, solidMaterial } from "../solid/solid-material.ts";
import {
  DRESSES,
  Dress,
  HEADGEAR,
  HELMETS,
  type Headgear,
  TORSOS,
  VariedPart,
  ZOMBIE_PARTS,
  type ZombiePart,
} from "./zombie-model.ts";
import { type Body, type Stance, ZombieRig } from "./zombie-rig.ts";

/** One of the dead, whether it is up or lies still. */
export type ShownZombie = { stance: Stance; body: Body; hasHelmet: boolean };

/** Something that has come off and flies about. */
export type ShownPiece = { part: ZombiePart | "helmet"; place: Position; turn: Position; luck: number };

/** Up, lying about, and what came off. */
const CAPACITY = 240;

const EYES: Readonly<Record<ZombieKind, Color>> = {
  [ZombieKind.shambler]: shining(new Color("#d8c850")),
  [ZombieKind.jogger]: shining(new Color("#ffd94a").multiplyScalar(1.2)),
  [ZombieKind.sprinter]: shining(new Color("#ff7a26").multiplyScalar(1.7)),
};
/** The light goes out of them. */
const DEAD_EYES = new Color("#1a1712");
/** Multiply the colours of a model, so that no two beside each other are alike. */
const TINTS = ["#ffffff", "#d9e4c8", "#efe0c8", "#c9d3dc", "#b9b39f", "#e9ecd6"].map((color) => new Color(color));

/** Draws the dead of a night and what is left of them, each kind of part in one call. */
export class ZombiesView {
  readonly group = new Group();
  readonly #material: ShaderMaterial;
  readonly #rig = new ZombieRig();
  readonly #parts = new Map<string, InstancedMesh>();
  readonly #loose = new Object3D();

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze);
    for (const [part, model] of Object.entries(ZOMBIE_PARTS)) {
      this.#addMesh(part, model);
    }
    for (const dress of DRESSES) {
      this.#addMesh(torsoName(dress), TORSOS[dress]);
    }
    for (const headgear of HEADGEAR) {
      this.#addMesh(helmetName(headgear), HELMETS[headgear]);
    }
    this.#loose.scale.setScalar(SOLDIER_VOXEL_METRES);
    this.show([], []);
  }

  /** Shows exactly these. */
  show(zombies: readonly ShownZombie[], pieces: readonly ShownPiece[]): void {
    for (const mesh of this.#parts.values()) {
      mesh.count = 0;
    }
    for (const zombie of zombies) {
      this.#showZombie(zombie);
    }
    for (const { part, place, turn, luck } of pieces) {
      this.#loose.position.set(...place);
      this.#loose.rotation.set(...turn);
      this.#loose.updateMatrix();
      this.#add(part === VariedPart.helmet ? helmetName(headgearOf(luck)) : part, this.#loose.matrix, tintOf(luck));
    }
    for (const mesh of this.#parts.values()) {
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor !== null) {
        mesh.instanceColor.needsUpdate = true;
      }
    }
  }

  dispose(): void {
    for (const mesh of this.#parts.values()) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.#material.dispose();
  }

  #showZombie({ stance, body, hasHelmet }: ShownZombie): void {
    const { kind, luck, fall } = stance;
    const tint = tintOf(luck);
    this.#rig.pose(stance, body, (part, at) => {
      if (part === VariedPart.torso) {
        this.#add(torsoName(dressOf(kind, luck)), at, tint);
      } else if (part === VariedPart.helmet) {
        if (hasHelmet) {
          this.#add(helmetName(headgearOf(luck)), at, tint);
        }
      } else {
        const eyes = fall === 0 ? EYES[kind] : DEAD_EYES;
        this.#add(part, at, part === VariedPart.eyes ? eyes : tint);
      }
    });
  }

  #add(name: string, at: Matrix4, tint: Color): void {
    const mesh = this.#parts.get(name);
    if (mesh !== undefined && mesh.count < CAPACITY) {
      mesh.setMatrixAt(mesh.count, at);
      mesh.setColorAt(mesh.count, tint);
      mesh.count += 1;
    }
  }

  #addMesh(name: string, model: readonly ModelBox[]): void {
    const mesh = new InstancedMesh(modelGeometry(model), this.#material, CAPACITY);
    mesh.setColorAt(0, DEAD_EYES);
    // Its bounds would have to be worked out anew every frame.
    mesh.frustumCulled = false;
    this.group.add(mesh);
    this.#parts.set(name, mesh);
  }
}

/** Sprinters have thrown off what they wore. */
function dressOf(kind: ZombieKind, luck: number): Dress {
  return kind === ZombieKind.sprinter ? Dress.shirt : oneOf(DRESSES, luck * 7);
}

function headgearOf(luck: number): Headgear {
  return oneOf(HEADGEAR, luck * 13);
}

function tintOf(luck: number): Color {
  return oneOf(TINTS, luck * 29);
}

/** Takes one by the part of a number behind the point. */
function oneOf<Item>(items: readonly [Item, ...Item[]] | readonly Item[], number: number): Item {
  const item = items[Math.floor((number % 1) * items.length)] ?? items[0];
  if (item === undefined) {
    throw new RangeError("There is nothing to take.");
  }
  return item;
}

function torsoName(dress: Dress): string {
  return `torso ${dress}`;
}

function helmetName(headgear: Headgear): string {
  return `helmet ${headgear}`;
}
