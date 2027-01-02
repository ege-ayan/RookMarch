import { ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { Color, Group, InstancedMesh, type Matrix4, Object3D, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { SOLDIER_VOXEL_METRES } from "../soldiers/soldier-model.ts";
import { modelGeometry, type Solid } from "../solid/box-model.ts";
import { shining, solidMaterial } from "../solid/solid-material.ts";
import { complexionOf, DEAD_EYES, tintOf } from "../zombies/complexion.ts";
import type { Stance } from "../zombies/zombie-rig.ts";
import type { ShownPiece, ShownZombie } from "../zombies/zombies-view.ts";
import { FALLEN_PARTS, FallenPart, FIGURES, Figure, fallenModel, figureOf } from "./fallen-model.ts";
import { FallenRig } from "./fallen-rig.ts";

/** Up and lying about, of each figure. No more than 120 are ever up, and of great ones there may be many. */
const CAPACITY: Readonly<Record<Figure, number>> = {
  [Figure.american]: 110,
  [Figure.german]: 110,
  [Figure.soviet]: 110,
  [Figure.runningAmerican]: 80,
  [Figure.runningGerman]: 80,
  [Figure.operator]: 40,
  [Figure.ox]: 120,
};
/** There are two of these on everybody. */
const PAIRED: ReadonlySet<FallenPart> = new Set([FallenPart.shin, FallenPart.foot, FallenPart.stump]);

const EYES: Readonly<Record<"ordinary" | "eager" | "howler", Color>> = {
  ordinary: shining(new Color("#e8d48a").multiplyScalar(1.3)),
  eager: shining(new Color("#ffb45a").multiplyScalar(1.7)),
  howler: shining(new Color("#ffffff").multiplyScalar(1.5)),
};
const LAMP = {
  calm: shining(new Color("#ff9a3a").multiplyScalar(0.8)),
  loud: shining(new Color("#ff9a3a").multiplyScalar(2.4)),
} as const;

/** What of a model flies about when it comes off. */
const PIECES: ReadonlyMap<ShownPiece["part"], readonly FallenPart[]> = new Map<
  ShownPiece["part"],
  readonly FallenPart[]
>([
  ["head", [FallenPart.head, FallenPart.hair]],
  ["helmet", [FallenPart.helmet]],
  ["arm", [FallenPart.foreLeft]],
  ["thigh", [FallenPart.thighLeft]],
  ["shin", [FallenPart.shin]],
]);

/** Draws the fallen of a battle who have got up again, and what is left of them. */
export class FallenView {
  readonly group = new Group();
  readonly #material: ShaderMaterial;
  readonly #rig = new FallenRig();
  readonly #figures: ReadonlyMap<Figure, ReadonlyMap<FallenPart, InstancedMesh>>;
  readonly #loose = new Object3D();

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze);
    this.#figures = new Map(FIGURES.map((figure) => [figure, this.#meshesOf(figure)]));
    this.show([], []);
  }

  /** Shows exactly these. */
  show(zombies: readonly ShownZombie[], pieces: readonly ShownPiece[]): void {
    for (const mesh of this.#meshes()) {
      mesh.count = 0;
    }
    for (const zombie of zombies) {
      this.#showOne(zombie);
    }
    for (const piece of pieces) {
      this.#showPiece(piece);
    }
    for (const mesh of this.#meshes()) {
      mesh.visible = mesh.count > 0;
      if (mesh.visible) {
        sendOnlyUsed(mesh);
      }
    }
  }

  dispose(): void {
    for (const mesh of this.#meshes()) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.#material.dispose();
  }

  *#meshes(): Generator<InstancedMesh> {
    for (const meshes of this.#figures.values()) {
      yield* meshes.values();
    }
  }

  #showOne({ stance, body, hasHelmet, afflictions }: ShownZombie): void {
    const figure = figureOf(stance.kind, stance.luck);
    const tint = complexionOf(stance, afflictions);
    const colours = new Map<FallenPart, Color | null>([
      [FallenPart.eyes, stance.fall === 0 ? eyesOf(stance.kind) : DEAD_EYES],
      [FallenPart.lamp, lampOf(stance)],
      [FallenPart.helmet, hasHelmet ? tint : null],
      [FallenPart.hair, hasHelmet ? null : tint],
    ]);
    this.#rig.pose(stance, body, (part, at) => {
      const colour = colours.get(part);
      if (colour !== null) {
        this.#add(figure, part, at, colour ?? tint);
      }
    });
  }

  #showPiece({ part, kind, place, turn, luck, size }: ShownPiece): void {
    this.#loose.scale.setScalar(SOLDIER_VOXEL_METRES * size);
    this.#loose.position.set(...place);
    this.#loose.rotation.set(...turn);
    this.#loose.updateMatrix();
    for (const one of PIECES.get(part) ?? []) {
      this.#add(figureOf(kind, luck), one, this.#loose.matrix, tintOf(luck));
    }
  }

  #add(figure: Figure, part: FallenPart, at: Matrix4, tint: Color): void {
    const mesh = this.#figures.get(figure)?.get(part);
    if (mesh !== undefined && mesh.count < mesh.instanceMatrix.count) {
      mesh.setMatrixAt(mesh.count, at);
      mesh.setColorAt(mesh.count, tint);
      mesh.count += 1;
    }
  }

  #meshesOf(figure: Figure): ReadonlyMap<FallenPart, InstancedMesh> {
    const model = fallenModel(figure);
    const made = FALLEN_PARTS.filter((part) => model[part].length > 0).map((part) => {
      return [part, this.#meshOf(model[part], CAPACITY[figure] * (PAIRED.has(part) ? 2 : 1))] as const;
    });
    return new Map(made);
  }

  #meshOf(solids: readonly Solid[], capacity: number): InstancedMesh {
    const mesh = new InstancedMesh(modelGeometry(solids), this.#material, capacity);
    mesh.setColorAt(0, DEAD_EYES);
    // Its bounds would have to be worked out anew every frame.
    mesh.frustumCulled = false;
    this.group.add(mesh);
    return mesh;
  }
}

/** Most places of a mesh are free most of the time, and the graphics card need not hear of those. */
function sendOnlyUsed({ count, instanceMatrix, instanceColor }: InstancedMesh): void {
  for (const attribute of [instanceMatrix, instanceColor]) {
    if (attribute !== null) {
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, count * attribute.itemSize);
      attribute.needsUpdate = true;
    }
  }
}

function eyesOf(kind: ZombieKind): Color {
  if (kind === ZombieKind.howler) {
    return EYES.howler;
  }
  return kind === ZombieKind.walker ? EYES.ordinary : EYES.eager;
}

/** The lamp of a radio blinks while somebody calls with it. */
function lampOf({ action, age, fall }: Stance): Color {
  if (fall !== 0) {
    return DEAD_EYES;
  }
  return action === ZombieAction.howl && age % 0.4 < 0.24 ? LAMP.loud : LAMP.calm;
}
