import { HAND_WEAPONS, type HandWeapon } from "@rookmarch/shared/combat/arsenal";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerPose } from "@rookmarch/shared/protocol/poses";
import { MAX_PLAYERS } from "@rookmarch/shared/rules";
import { TEAMS, Team } from "@rookmarch/shared/team";
import { Group, InstancedMesh, type Matrix4, type ShaderMaterial, Vector3 } from "three";

import type { Haze } from "../finish.ts";
import { modelGeometry } from "../solid/box-model.ts";
import { solidMaterial } from "../solid/solid-material.ts";
import { TORCH_MODEL } from "../weapons/torch.ts";
import { tipOf, WEAPON_MODELS } from "../weapons/weapon-models.ts";
import type { Mount } from "./mount.ts";
import { type SoldierPart, soldierModel } from "./soldier-model.ts";
import { SoldierRig } from "./soldier-rig.ts";
import { AT_REST, type Motion, nextMotion } from "./steps.ts";

/**
 * `weapon` is what they hold, null for nothing, and `mount` what they have hold of instead. `isCarried` tells that
 * something moves them, not their legs.
 */
export type ShownSoldier = {
  pose: PlayerPose;
  team: Team;
  weapon: HandWeapon | null;
  mount: Mount | null;
  isCarried: boolean;
};

/** How high the middle of a body is, and how far from there it may be hit. */
const MIDDLE_METRES = 0.9;
const BODY_METRES = 1.3;

/** Draws all soldiers, each kind of body part of a team in one call. */
export class SoldiersView {
  readonly group = new Group();
  readonly #rig = new SoldierRig();
  readonly #material: ShaderMaterial;
  readonly #squads: Readonly<Record<Team, Squad>>;
  readonly #armoury: Armoury;
  #seen = new Map<number, { feet: Position; motion: Motion }>();
  /** Where the muzzles were in the last frame. */
  readonly #muzzles = new Map<number, Position>();
  readonly #torches: InstancedMesh;
  /** Where the glass of their torches was in the last frame, from their feet. */
  readonly #lamps = new Map<number, Position>();

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze);
    this.#squads = {
      [Team.allies]: new Squad(Team.allies, this.#material),
      [Team.axis]: new Squad(Team.axis, this.#material),
      [Team.comintern]: new Squad(Team.comintern, this.#material),
    };
    this.#armoury = new Armoury(this.#material);
    this.#torches = new InstancedMesh(modelGeometry(TORCH_MODEL), this.#material, MAX_PLAYERS);
    this.#torches.frustumCulled = false;
    this.group.add(this.#torches);
    this.group.add(...TEAMS.map((team) => this.#squads[team].group), this.#armoury.group);
  }

  /** Lets a soldier strike with what is in their hands. */
  strike(id: number): void {
    this.#jolt(id, { blow: 0 });
  }

  /** Lets the weapon of a soldier kick. */
  fire(id: number): void {
    this.#jolt(id, { recoil: 1 });
  }

  /** Where the weapon of a soldier ends, null for somebody who is not shown with one. */
  muzzleOf(id: number): Position | null {
    return this.#muzzles.get(id) ?? null;
  }

  /** Where the torch of a soldier shines from, in metres from their feet. Null for somebody who is not shown with one. */
  torchOf(id: number): Position | null {
    return this.#lamps.get(id) ?? null;
  }

  /** Lets whoever is hit at this place wince. */
  wince([x, y, z]: Position): void {
    const near = Array.from(this.#seen, ([id, { feet }]) => {
      return { id, metres: Math.hypot(feet[0] - x, feet[1] + MIDDLE_METRES - y, feet[2] - z) };
    }).toSorted((one, other) => one.metres - other.metres);
    const [nearest] = near;
    if (nearest !== undefined && nearest.metres < BODY_METRES) {
      this.#jolt(nearest.id, { flinch: 1 });
    }
  }

  /** Shows exactly these soldiers from the next frame on, `seconds` after the last one. */
  show(soldiers: readonly ShownSoldier[], seconds: number): void {
    for (const squad of Object.values(this.#squads)) {
      squad.clear();
    }
    this.#armoury.clear();
    this.#muzzles.clear();
    this.#torches.count = 0;
    this.#lamps.clear();
    const seen = new Map<number, { feet: Position; motion: Motion }>();
    for (const { pose, team, weapon, mount, isCarried } of soldiers) {
      const before = this.#seen.get(pose.id);
      const motion = before === undefined ? AT_REST : nextMotion(before, { pose, isCarried }, seconds);
      seen.set(pose.id, { feet: pose.feet, motion });
      this.#rig.pose({ pose, weapon, mount }, motion, {
        part: (part, at) => {
          this.#squads[team].add(part, at);
        },
        weapon: (held, at) => {
          this.#armoury.add(held, at);
          this.#muzzles.set(pose.id, new Vector3(...tipOf(held)).applyMatrix4(at).toArray());
        },
        torch: (at) => {
          this.#torches.setMatrixAt(this.#torches.count, at);
          this.#torches.count += 1;
          this.#torches.instanceMatrix.needsUpdate = true;
          this.#lamps.set(
            pose.id,
            new Vector3()
              .setFromMatrixPosition(at)
              .sub(new Vector3(...pose.feet))
              .toArray(),
          );
        },
      });
    }
    this.#torches.visible = this.#torches.count > 0;
    this.#seen = seen;
  }

  dispose(): void {
    for (const squad of Object.values(this.#squads)) {
      squad.dispose();
    }
    this.#armoury.dispose();
    this.#torches.geometry.dispose();
    this.#torches.dispose();
    this.#material.dispose();
  }

  #jolt(id: number, change: Partial<Motion>): void {
    const seen = this.#seen.get(id);
    if (seen !== undefined) {
      this.#seen.set(id, { ...seen, motion: { ...seen.motion, ...change } });
    }
  }
}

/** The body parts of one team's soldiers. */
class Squad {
  readonly group = new Group();
  readonly #meshes: Readonly<Record<SoldierPart, InstancedMesh>>;

  constructor(team: Team, material: ShaderMaterial) {
    const model = soldierModel(team);
    const meshOf = (part: SoldierPart, perSoldier: number): InstancedMesh => {
      const mesh = new InstancedMesh(modelGeometry(model[part]), material, MAX_PLAYERS * perSoldier);
      // Its bounds would have to be worked out anew every frame.
      mesh.frustumCulled = false;
      this.group.add(mesh);
      return mesh;
    };
    this.#meshes = {
      head: meshOf("head", 1),
      torso: meshOf("torso", 1),
      hips: meshOf("hips", 1),
      parachute: meshOf("parachute", 1),
      upperArm: meshOf("upperArm", 2),
      forearm: meshOf("forearm", 2),
      thigh: meshOf("thigh", 2),
      shin: meshOf("shin", 2),
      foot: meshOf("foot", 2),
    };
  }

  clear(): void {
    for (const mesh of Object.values(this.#meshes)) {
      mesh.count = 0;
      mesh.visible = false;
    }
  }

  add(part: SoldierPart, at: Matrix4): void {
    const mesh = this.#meshes[part];
    mesh.setMatrixAt(mesh.count, at);
    mesh.count += 1;
    mesh.visible = true;
    mesh.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    for (const mesh of Object.values(this.#meshes)) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
  }
}

/** The weapons in all hands. Both teams share them. */
class Armoury {
  readonly group = new Group();
  readonly #meshes = new Map<HandWeapon, InstancedMesh>();

  constructor(material: ShaderMaterial) {
    for (const weapon of HAND_WEAPONS) {
      const mesh = new InstancedMesh(modelGeometry(WEAPON_MODELS[weapon]), material, MAX_PLAYERS);
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.#meshes.set(weapon, mesh);
    }
    this.clear();
  }

  clear(): void {
    for (const mesh of this.#meshes.values()) {
      mesh.count = 0;
      mesh.visible = false;
    }
  }

  add(weapon: HandWeapon, at: Matrix4): void {
    const mesh = this.#meshes.get(weapon);
    if (mesh !== undefined) {
      mesh.setMatrixAt(mesh.count, at);
      mesh.count += 1;
      mesh.visible = true;
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  dispose(): void {
    for (const mesh of this.#meshes.values()) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
  }
}
