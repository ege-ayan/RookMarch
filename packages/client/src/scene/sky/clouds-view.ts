import { CEILING_METRES } from "@rookmarch/shared/vehicles/airspace";
import { WORLD_METRES } from "@rookmarch/shared/world/dimensions";
import { Color, InstancedMesh, Matrix4, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { type ModelBox, modelGeometry } from "../solid/box-model.ts";
import { solidMaterial } from "../solid/solid-material.ts";

/** There is about one cloud in every square this wide, in metres. */
const SPACING = 190;
/** How many of these squares there are eastwards and southwards. */
const SQUARES = { x: 12, z: 9 } as const;
/** No aircraft gets as high as the lowest cloud. */
const LOWEST = CEILING_METRES + 22;
const HEIGHTS = 45;
const PUFFS = 5;

const COLORS = ["#e6e1c9", "#ddd7bd", "#d5cfb3"] as const;

/** Clouds over the whole map. In the empty sky they are all that shows a pilot which way they turn. */
export class CloudsView {
  readonly mesh: InstancedMesh;
  readonly #material: ShaderMaterial;

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze);
    this.mesh = new InstancedMesh(
      modelGeometry(Array.from({ length: SQUARES.x * SQUARES.z }, (_, index) => cloud(index)).flat()),
      this.#material,
      1,
    );
    this.mesh.setMatrixAt(0, new Matrix4());
    this.dye("#ffffff");
  }

  /** Lets this colour shine through all of them. */
  dye(color: string): void {
    this.mesh.setColorAt(0, new Color(color));
    if (this.mesh.instanceColor !== null) {
      this.mesh.instanceColor.needsUpdate = true;
    }
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.dispose();
    this.#material.dispose();
  }
}

/** A few flat boxes that overlap. The same number always gives the same cloud. */
function cloud(index: number): ModelBox[] {
  const chance = (use: number): number => share(index * 64 + use);
  const middle = (axis: "x" | "z", square: number, use: number): number => {
    return WORLD_METRES[axis] / 2 + (square + 0.15 + chance(use) * 0.7 - SQUARES[axis] / 2) * SPACING;
  };
  const [x, z] = [middle("x", index % SQUARES.x, 0), middle("z", Math.floor(index / SQUARES.x), 1)];
  const y = LOWEST + chance(2) * HEIGHTS;
  return Array.from({ length: PUFFS }, (_, puff): ModelBox => {
    const use = 3 + puff * 6;
    const [east, south] = [x + (chance(use) - 0.5) * 44, z + (chance(use + 1) - 0.5) * 30];
    const [halfWidth, halfDepth] = [9 + chance(use + 2) * 15, 7 + chance(use + 3) * 10];
    const [bottom, height] = [y + chance(use + 4) * 4, 4 + chance(use + 5) * 6];
    return {
      from: [east - halfWidth, bottom, south - halfDepth],
      to: [east + halfWidth, bottom + height, south + halfDepth],
      color: COLORS[puff % COLORS.length] ?? COLORS[0],
    };
  });
}

/** A number from 0 to 1 that looks random but always follows from `seed`. */
function share(seed: number): number {
  let bits = Math.imul(seed + 1, 0x9e_37_79_b1);
  bits = Math.imul(bits ^ (bits >>> 15), 0x85_eb_ca_6b);
  return ((bits ^ (bits >>> 13)) >>> 0) / 0x1_00_00_00_00;
}
