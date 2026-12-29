import type { Position } from "@rookmarch/shared/movement/collision";
import type { TankOrgan } from "@rookmarch/shared/vehicles/tank-insides";
import { type BufferGeometry, Color, EdgesGeometry, Group, type Material, Mesh, type Object3D, Vector3 } from "three";

import { modelGeometry, type Solid } from "../solid/box-model.ts";
import { INSIDE_COLORS, type Inside, type InsideModel } from "./inside.ts";
import { pieceGeometry } from "./piece.ts";
import {
  drawnLines,
  glassDepth,
  glassMaterial,
  type InsideLook,
  insideLook,
  type SideColors,
  skinMaterial,
  type XrayLight,
} from "./xray-materials.ts";

/** A part of the outside, in voxels from the middle or from the ring of the turret. */
export type Shell = { solids: readonly Solid[]; at?: Position; isInTurret?: boolean; isPlated?: boolean };

/** Something to look through. A turret turns about its ring, which is given in voxels. */
export type Opened = {
  voxelMetres: number;
  shells: readonly Shell[];
  insides: readonly InsideModel[];
  ring?: Position;
  /** Lines of its skeleton, in voxels, two ends each. */
  frame?: BufferGeometry;
};

type InsidePart = { inside: Inside; organ: TankOrgan | null; look: InsideLook; mesh: Mesh; middle: Vector3 };

/** From which angle on, in degrees, an edge is one to be drawn. */
const SHARP = 24;
const LINES = { near: 0.26, clear: 0.1, hidden: 0.05, frame: 0.2 } as const;
/** What is inside comes first, then the glass that is nearest, and its lines last. */
const Order = { inside: 0, hidden: 1, depth: 2, glass: 3, lines: 4 } as const;

/** Draws the outside as glass and everything inside as it is. */
export class OpenedView {
  readonly group = new Group();
  readonly parts: readonly InsidePart[];
  readonly #turret = new Group();
  readonly #skins: Mesh[] = [];
  readonly #light: XrayLight;
  readonly #waste: { dispose: () => void }[] = [];

  constructor({ voxelMetres, shells, insides, ring, frame }: Opened, light: XrayLight, sides: SideColors | null) {
    this.#light = light;
    this.group.scale.setScalar(voxelMetres);
    this.#turret.position.set(...(ring ?? ([0, 0, 0] as const)));
    this.group.add(this.#turret);
    this.parts = insides.map(({ inside, organ, pieces, isInTurret = false, isClear = false }) => {
      const look = insideLook(INSIDE_COLORS[inside], light, isClear);
      const geometry = this.#kept(pieceGeometry(pieces));
      const mesh = this.#mesh(geometry, this.#kept(look.material), isClear ? Order.hidden : Order.inside);
      const home = isInTurret ? this.#turret : this.group;
      home.add(mesh);
      if (isClear) {
        const edges = this.#kept(new EdgesGeometry(geometry, SHARP));
        home.add(this.#lines(edges, new Color(INSIDE_COLORS[inside]), LINES.clear, Order.hidden));
      }
      geometry.computeBoundingBox();
      const middle = geometry.boundingBox?.getCenter(new Vector3()) ?? new Vector3();
      return { inside, organ: organ ?? null, look, mesh, middle };
    });
    const materials = {
      depth: this.#kept(glassDepth(light)),
      plain: this.#kept(glassMaterial(light, null)),
      plated: this.#kept(glassMaterial(light, sides)),
      skin: this.#kept(skinMaterial(light)),
    };
    for (const { solids, at = [0, 0, 0] as const, isInTurret = false, isPlated = false } of shells) {
      const shape = this.#kept(modelGeometry(solids));
      const edges = this.#kept(new EdgesGeometry(shape, SHARP));
      const skin = this.#mesh(shape, materials.skin, Order.inside);
      this.#skins.push(skin);
      const hidden = this.#lines(edges, light.tint.value, LINES.hidden, Order.hidden);
      hidden.material.depthTest = false;
      const all = [
        skin,
        hidden,
        this.#mesh(shape, materials.depth, Order.depth),
        this.#mesh(shape, isPlated ? materials.plated : materials.plain, Order.glass),
        this.#lines(edges, light.tint.value, LINES.near, Order.lines),
      ];
      for (const one of all) {
        one.position.set(...at);
        (isInTurret ? this.#turret : this.group).add(one);
      }
    }
    if (frame !== undefined) {
      this.group.add(this.#lines(this.#kept(frame), new Color("#9fc4d6"), LINES.frame, Order.hidden));
    }
  }

  turn(turretYaw: number): void {
    this.#turret.rotation.y = turretYaw;
  }

  /** Call for every frame: what the rays have passed needs no skin any more. */
  settle(end: number): void {
    for (const skin of this.#skins) {
      skin.visible = this.#light.scan.value < end;
    }
  }

  dispose(): void {
    for (const one of this.#waste) {
      one.dispose();
    }
  }

  #mesh(geometry: BufferGeometry, material: Material, order: number): Mesh {
    const mesh = new Mesh(geometry, material);
    mesh.renderOrder = order;
    return mesh;
  }

  #lines(geometry: BufferGeometry, color: Color, strength: number, order: number): ReturnType<typeof drawnLines> {
    const lines = drawnLines(geometry, this.#light, color, strength);
    lines.renderOrder = order;
    this.#kept(lines.material);
    return lines;
  }

  #kept<Kept extends { dispose: () => void }>(one: Kept): Kept {
    this.#waste.push(one);
    return one;
  }
}

/** Where the middle of something inside is in the world. */
export function placeOf({ mesh, middle }: { mesh: Object3D; middle: Vector3 }): Vector3 {
  return mesh.localToWorld(middle.clone());
}
