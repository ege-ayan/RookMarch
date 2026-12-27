import type { Position } from "@rookmarch/shared/movement/collision";
import { ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { Color, Group, InstancedMesh, Matrix4, Object3D, type ShaderMaterial } from "three";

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
import { PROPS, Prop, SHINING_PROPS } from "./zombie-props.ts";
import { type Body, type Placing, type Stance, ZombieRig } from "./zombie-rig.ts";

/** One of the dead, whether it is up or lies still. */
export type ShownZombie = { stance: Stance; body: Body; hasHelmet: boolean };

/** Something that has come off and flies about. */
export type ShownPiece = {
  part: ZombiePart | "helmet" | Prop;
  place: Position;
  turn: Position;
  luck: number;
  /** Next to the same part of a soldier. */
  size: number;
};

/** Up, lying about, and what came off. */
const CAPACITY = 240;

const EYES: Readonly<Record<ZombieKind, Color>> = {
  [ZombieKind.shambler]: shining(new Color("#d8c850")),
  [ZombieKind.jogger]: shining(new Color("#ffd94a").multiplyScalar(1.2)),
  [ZombieKind.sprinter]: shining(new Color("#ff7a26").multiplyScalar(1.7)),
  [ZombieKind.drowned]: shining(new Color("#a8ffd0")),
  [ZombieKind.howler]: shining(new Color("#ffffff").multiplyScalar(1.4)),
  [ZombieKind.leaper]: shining(new Color("#ff2a1a").multiplyScalar(2)),
  [ZombieKind.doorman]: shining(new Color("#ffd94a").multiplyScalar(1.2)),
  [ZombieKind.ox]: shining(new Color("#ff5a1a").multiplyScalar(2)),
  [ZombieKind.oldIron]: shining(new Color("#ff8a2a").multiplyScalar(2.4)),
};
const BILE = shining(new Color("#8dff4a").multiplyScalar(1.1));
const FIRE = shining(new Color("#ff8a2a").multiplyScalar(1.8));
const SIREN = { calm: shining(new Color("#7a1a10")), loud: shining(new Color("#ff3a20").multiplyScalar(2.6)) } as const;
/** Of all kinds but the ordinary ones only a few are ever about. */
const PROP_CAPACITY = 48;
/** How much one swells before it bursts, in a second. */
const SWELLING = 0.42;
/** The light goes out of them. */
const DEAD_EYES = new Color("#1a1712");
const WHITE = new Color("#ffffff");
/** Multiply the colours of a model, so that no two beside each other are alike. */
const TINTS = ["#ffffff", "#d9e4c8", "#efe0c8", "#c9d3dc", "#b9b39f", "#e9ecd6"].map((color) => new Color(color));

/** Draws the dead of a night and what is left of them, each kind of part in one call. */
export class ZombiesView {
  readonly group = new Group();
  readonly #material: ShaderMaterial;
  readonly #rig = new ZombieRig();
  readonly #parts = new Map<string, InstancedMesh>();
  readonly #loose = new Object3D();
  readonly #swollen = new Matrix4();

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
    for (const [prop, model] of Object.entries(PROPS)) {
      this.#addMesh(prop, model, PROP_CAPACITY);
    }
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
    for (const { part, place, turn, luck, size } of pieces) {
      this.#loose.scale.setScalar(SOLDIER_VOXEL_METRES * size);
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

  #showZombie(zombie: ShownZombie): void {
    const { stance, body } = zombie;
    const tint = tintOf(stance.luck);
    const eyes = stance.fall === 0 ? EYES[stance.kind] : DEAD_EYES;
    this.#rig.pose(stance, body, (part, at) => {
      const model = modelOf(part, zombie);
      if (model !== null) {
        this.#add(model, at, part === VariedPart.eyes ? eyes : tint);
      }
      if (part === VariedPart.torso) {
        this.#dressUp(stance, at);
      }
    });
  }

  /** Puts on what only its kind has. */
  #dressUp(stance: Stance, at: Matrix4): void {
    const { action, age } = stance;
    const isDead = stance.fall !== 0;
    const swelling = action === ZombieAction.swell && !isDead ? 1 + age * SWELLING : 1;
    const place = this.#swollen.copy(at).scale(this.#loose.scale.setScalar(swelling));
    for (const prop of propsOf(stance)) {
      this.#add(prop, place, SHINING_PROPS.has(prop) ? glowOf(prop, stance) : WHITE);
    }
  }

  #add(name: string, at: Matrix4, tint: Color): void {
    const mesh = this.#parts.get(name);
    if (mesh !== undefined && mesh.count < mesh.instanceMatrix.count) {
      mesh.setMatrixAt(mesh.count, at);
      mesh.setColorAt(mesh.count, tint);
      mesh.count += 1;
    }
  }

  #addMesh(name: string, model: readonly ModelBox[], capacity: number = CAPACITY): void {
    const mesh = new InstancedMesh(modelGeometry(model), this.#material, capacity);
    mesh.setColorAt(0, DEAD_EYES);
    // Its bounds would have to be worked out anew every frame.
    mesh.frustumCulled = false;
    this.group.add(mesh);
    this.#parts.set(name, mesh);
  }
}

const DRESS_OF: Readonly<Partial<Record<ZombieKind, Dress>>> = {
  // They have thrown off what they wore.
  [ZombieKind.sprinter]: Dress.shirt,
  [ZombieKind.howler]: Dress.coat,
  [ZombieKind.leaper]: Dress.tunic,
  [ZombieKind.doorman]: Dress.apron,
  [ZombieKind.ox]: Dress.shirt,
};

function dressOf(kind: ZombieKind, luck: number): Dress {
  return DRESS_OF[kind] ?? oneOf(DRESSES, luck * 7);
}

function propsOf({ kind, isArmoured }: Stance): readonly Prop[] {
  switch (kind) {
    case ZombieKind.drowned:
      return [Prop.belly, Prop.bile];
    case ZombieKind.howler:
      return [Prop.siren, Prop.sirenLamp];
    case ZombieKind.leaper:
      return [Prop.chute];
    case ZombieKind.ox:
      return [Prop.yoke, Prop.lantern];
    case ZombieKind.oldIron:
      return isArmoured ? [Prop.boiler, Prop.embers, Prop.plates] : [Prop.boiler, Prop.embers];
    case ZombieKind.shambler:
    case ZombieKind.jogger:
    case ZombieKind.sprinter:
    case ZombieKind.doorman:
      return [];
  }
}

/** What to draw for a part of this one, null if it has none. */
function modelOf(part: Parameters<Placing>[0], { stance, hasHelmet }: ShownZombie): string | null {
  const { kind, luck, isArmoured } = stance;
  if (part === VariedPart.torso) {
    return torsoName(dressOf(kind, luck));
  }
  if (part === VariedPart.hips) {
    return kind === ZombieKind.doorman && isArmoured ? Prop.door : null;
  }
  if (part === VariedPart.helmet) {
    return hasHelmet ? helmetName(headgearOf(luck)) : null;
  }
  return part === VariedPart.rightArm ? rightArmOf(stance) : part;
}

function rightArmOf({ kind, isArmoured }: Stance): ZombiePart | Prop {
  if (kind === ZombieKind.oldIron && isArmoured) {
    return Prop.gun;
  }
  return kind === ZombieKind.ox || kind === ZombieKind.oldIron ? Prop.greatArm : VariedPart.arm;
}

/** The lamp of a siren turns while that is heard. */
function glowOf(prop: Prop, { action, age, fall }: Stance): Color {
  if (fall !== 0) {
    return DEAD_EYES;
  }
  if (prop === Prop.sirenLamp) {
    return action === ZombieAction.howl && age % 0.4 < 0.24 ? SIREN.loud : SIREN.calm;
  }
  return prop === Prop.bile ? BILE : FIRE;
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
