import type { Position } from "@rookmarch/shared/movement/collision";
import { Affliction, type Afflictions } from "@rookmarch/shared/night/afflictions";
import { ZombieAction, type ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { Color, Group, InstancedMesh, Matrix4, Object3D, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { SOLDIER_VOXEL_METRES } from "../soldiers/soldier-model.ts";
import { type ModelBox, modelGeometry } from "../solid/box-model.ts";
import { shining, solidMaterial } from "../solid/solid-material.ts";
import { LOOKS } from "./zombie-looks.ts";
import {
  ARMS,
  DRESSES,
  type Dress,
  PlainPart,
  TORSOS,
  VariedPart,
  ZOMBIE_PARTS,
  type ZombiePart,
} from "./zombie-model.ts";
import { PROPS, Prop, SHINING_PROPS } from "./zombie-props.ts";
import { type Body, type Placing, type Stance, ZombieRig } from "./zombie-rig.ts";

/** One of the dead, whether it is up or lies still. */
export type ShownZombie = { stance: Stance; body: Body; hasHelmet: boolean; afflictions: Afflictions };

/** Something that has come off and flies about. */
export type ShownPiece = {
  part: ZombiePart | Prop;
  place: Position;
  turn: Position;
  luck: number;
  /** Next to the same part of a soldier. */
  size: number;
};

/** Up, lying about, and what came off. */
const CAPACITY = 240;

const SIREN = { calm: shining(new Color("#7a1a10")), loud: shining(new Color("#ff3a20").multiplyScalar(2.6)) } as const;
const HEAD: ZombiePart = "head";
/** What is seen of an affliction. */
const STRUCK = shining(new Color("#a8dcff").multiplyScalar(1.6));
const FROZEN = new Color("#8fc6e0");
const BURNT = new Color("#ff9a4a").multiplyScalar(1.3);
const CHARRED = new Color("#6a5144");
const FIRE = shining(new Color("#ff8a2a").multiplyScalar(1.8));
/** Of all kinds but the ordinary ones only a few are ever about. */
const PROP_CAPACITY = 72;
/** How much one swells before it bursts, in a second. */
const SWELLING = 0.42;
/** The light goes out of them. */
const DEAD_EYES = new Color("#1a1712");
/** For what keeps its own colours. */
const PLAIN = new Color("#ffffff");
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
      this.#addMesh(armName(dress), ARMS[dress]);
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
      this.#add(part, this.#loose.matrix, tintOf(luck));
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
    const { stance, body, afflictions } = zombie;
    const tint = complexionOf(stance, afflictions);
    // One that begs keeps them shut, or it would give itself away.
    const eyes = stance.fall === 0 && stance.action !== ZombieAction.plead ? LOOKS[stance.kind].eyes : DEAD_EYES;
    this.#rig.pose(stance, body, (part, at) => {
      const model = modelOf(part, zombie);
      if (model !== null) {
        this.#add(model, at, part === VariedPart.eyes ? eyes : tint);
      }
      this.#dressUp(part, stance, at);
    });
  }

  /** Puts on what only its kind has. */
  #dressUp(part: Parameters<Placing>[0], stance: Stance, at: Matrix4): void {
    const { action, age, kind } = stance;
    const props = propsOn(part, stance);
    if (props.length === 0) {
      return;
    }
    const isDead = stance.fall !== 0;
    const swelling = action === ZombieAction.swell && !isDead ? 1 + age * SWELLING : 1;
    const place = this.#swollen.copy(at).scale(this.#loose.scale.setScalar(swelling));
    for (const prop of props) {
      this.#add(prop, place, SHINING_PROPS.has(prop) ? glowOf(prop, stance) : (LOOKS[kind].skin ?? PLAIN));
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

function dressOf(kind: ZombieKind, luck: number): Dress {
  return oneOf(LOOKS[kind].dresses, luck * 7);
}

/** What to draw for a part of this one, null if it has none. */
function modelOf(part: Parameters<Placing>[0], { stance, hasHelmet }: ShownZombie): string | null {
  const { kind, luck } = stance;
  const dress = dressOf(kind, luck);
  switch (part) {
    case VariedPart.torso:
      return torsoName(dress);
    case VariedPart.hips:
      return null;
    case VariedPart.helmet:
      return hasHelmet && LOOKS[kind].shield === undefined ? part : null;
    case VariedPart.arm:
    case VariedPart.rightArm:
      return LOOKS[kind].arms ?? armName(dress);
    case PlainPart.head:
    case PlainPart.jaw:
    case VariedPart.eyes:
    case PlainPart.thigh:
    case PlainPart.shin:
    case PlainPart.stump:
      return part;
  }
}

/** What else is on a part of this one. */
function propsOn(part: Parameters<Placing>[0], { kind, isArmoured, luck }: Stance): readonly Prop[] {
  const { wears = [], onHead = [], mayWear = [], holds, shield, isShieldLow = false } = LOOKS[kind];
  const worn = (isLow: boolean): readonly Prop[] =>
    isArmoured && shield !== undefined && isShieldLow === isLow ? [shield] : [];
  const held = (thing: Prop | undefined): readonly Prop[] => (thing === undefined ? [] : [thing]);
  const props = new Map<Parameters<Placing>[0], readonly Prop[]>([
    [VariedPart.torso, [...wears, ...worn(false)]],
    [VariedPart.hips, worn(true)],
    [HEAD, [...onHead, ...hatOf(mayWear, luck)]],
    [VariedPart.arm, held(holds?.left)],
    [VariedPart.rightArm, held(holds?.right)],
  ]);
  return props.get(part) ?? [];
}

/** About every other one has lost its hat on the way. */
function hatOf(hats: readonly Prop[], luck: number): readonly Prop[] {
  const hat = hats[Math.floor(((luck * 11) % 1) * hats.length * 2)];
  return hat === undefined ? [] : [hat];
}

/** How somebody looks whom something has happened to: burning, frozen or struck by lightning. */
function complexionOf({ kind, luck, age, stride }: Stance, afflictions: Afflictions): Color {
  const own = LOOKS[kind].skin ?? tintOf(luck);
  if (afflictions === 0) {
    return own;
  }
  const flicker = Math.sin((age + stride) * 31 + luck * 40);
  if ((afflictions & Affliction.shock) !== 0) {
    return flicker > 0 ? STRUCK : own;
  }
  if ((afflictions & Affliction.chill) !== 0) {
    return FROZEN;
  }
  return flicker > 0 ? BURNT : CHARRED;
}

/** The lamp of a siren turns while that is heard. */
function glowOf(prop: Prop, { kind, action, age, fall }: Stance): Color {
  if (fall !== 0) {
    return DEAD_EYES;
  }
  if (prop === Prop.sirenLamp) {
    return action === ZombieAction.howl && age % 0.4 < 0.24 ? SIREN.loud : SIREN.calm;
  }
  return LOOKS[kind].glow ?? FIRE;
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

function armName(dress: Dress): string {
  return `arm ${dress}`;
}
