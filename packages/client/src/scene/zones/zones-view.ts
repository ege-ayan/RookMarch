import type { Position } from "@rookmarch/shared/movement/collision";
import { StrongholdKind } from "@rookmarch/shared/strongholds";
import type { Team } from "@rookmarch/shared/team";
import { ZONE_LETTERS } from "@rookmarch/shared/zones";
import { Color, Group, InstancedMesh, MathUtils, Object3D, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { modelGeometry } from "../solid/box-model.ts";
import { Fleet } from "../solid/fleet.ts";
import { shining, solidMaterial } from "../solid/solid-material.ts";
import { FLAG_MODELS, FLAG_VOXEL_METRES, POLE_METRES, POLE_MODEL } from "./flag-models.ts";
import { HOLDER_COLORS, Holder } from "./holder.ts";

/** A zone or a stronghold as it is drawn. */
export type ShownZone = {
  /** What it is called, and what kind of stronghold it is. Null for a zone. */
  name: string;
  kind: StrongholdKind | null;
  place: Position;
  /** Places on the ground all around it. */
  border: readonly Position[];
  holder: Holder;
  flag: Team | null;
  /** How far up the flag is, from 0 to 1. */
  raised: number;
  isContested: boolean;
};

/** How many places there are at most around one zone. */
export const BORDER_MARKS = 40;

/** How many flags a map can have: those of its zones, and one for each kind of stronghold. */
const MOST_FLAGS = ZONE_LETTERS.length + Object.keys(StrongholdKind).length;
const ONLY_KIND = 0;
/** A flag that is down hangs this high, in metres. */
const LOWEST_METRES = 2.4;
const COLORS: Readonly<Record<Holder, Color>> = {
  [Holder.nobody]: shining(new Color(HOLDER_COLORS[Holder.nobody])),
  [Holder.friends]: shining(new Color(HOLDER_COLORS[Holder.friends])),
  [Holder.enemies]: shining(new Color(HOLDER_COLORS[Holder.enemies])),
};
/** How a flag moves in the wind: how far to each side, in radians, and how quickly. */
const WIND = { from: 0.5, sway: 0.28, perSecond: 1.7 } as const;

/** Draws the flags of the zones, and where these end. */
export class ZonesView {
  readonly group = new Group();
  readonly #material: ShaderMaterial;
  readonly #poles: InstancedMesh;
  readonly #marks: InstancedMesh;
  readonly #flags: Fleet<"cloth">;
  readonly #placed = new Object3D();
  #seconds = 0;

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze);
    this.#poles = new InstancedMesh(modelGeometry(POLE_MODEL), this.#material, MOST_FLAGS);
    const mark = modelGeometry([{ from: [-0.45, 0, -0.09], to: [0.45, 0.1, 0.09], color: "#ffffff" }]);
    this.#marks = new InstancedMesh(mark, this.#material, MOST_FLAGS * BORDER_MARKS);
    this.#marks.setColorAt(0, new Color());
    for (const mesh of [this.#poles, this.#marks]) {
      mesh.frustumCulled = false;
    }
    const cloth = { part: "cloth", capacity: MOST_FLAGS } as const;
    this.#flags = new Fleet({ [ONLY_KIND]: FLAG_MODELS }, [cloth], this.#material);
    this.group.add(this.#poles, this.#marks, this.#flags.group);
  }

  /** Shows exactly these, `seconds` after the last frame. */
  show(zones: readonly ShownZone[], seconds: number): void {
    this.#seconds += seconds;
    this.group.visible = zones.length > 0;
    this.#flags.clear();
    this.#marks.count = 0;
    this.#poles.count = zones.length;
    for (const [index, zone] of zones.entries()) {
      this.#place(zone.place, 0, FLAG_VOXEL_METRES);
      this.#poles.setMatrixAt(index, this.#placed.matrix);
      this.#hoist(zone, index);
      this.#surround(zone);
    }
    this.#flags.commit();
    this.#poles.instanceMatrix.needsUpdate = true;
    this.#marks.instanceMatrix.needsUpdate = true;
    if (this.#marks.instanceColor !== null) {
      this.#marks.instanceColor.needsUpdate = true;
    }
  }

  dispose(): void {
    this.#flags.dispose();
    for (const mesh of [this.#poles, this.#marks]) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.#material.dispose();
  }

  #hoist({ place: [x, y, z], flag, raised }: ShownZone, index: number): void {
    if (flag !== null) {
      const height = MathUtils.lerp(LOWEST_METRES, POLE_METRES, raised);
      const turn = WIND.from + Math.sin(this.#seconds * WIND.perSecond + index) * WIND.sway;
      this.#place([x, y + height, z], turn, FLAG_VOXEL_METRES);
      this.#flags.add({ kind: ONLY_KIND, make: flag }, "cloth", this.#placed.matrix);
    }
  }

  #surround({ place, border, holder }: ShownZone): void {
    for (const mark of border) {
      this.#place(mark, Math.atan2(mark[0] - place[0], mark[2] - place[2]), 1);
      this.#marks.setMatrixAt(this.#marks.count, this.#placed.matrix);
      this.#marks.setColorAt(this.#marks.count, COLORS[holder]);
      this.#marks.count += 1;
    }
  }

  #place(place: Position, turn: number, scale: number): void {
    this.#placed.position.set(...place);
    this.#placed.rotation.y = turn;
    this.#placed.scale.setScalar(scale);
    this.#placed.updateMatrix();
  }
}
