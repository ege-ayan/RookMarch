import { HAND_WEAPONS, type HandWeapon } from "@rookmarch/shared/combat/arsenal";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerPose } from "@rookmarch/shared/protocol/poses";
import { MAX_PLAYERS } from "@rookmarch/shared/rules";
import { TEAMS, Team } from "@rookmarch/shared/team";
import { Group, InstancedMesh, MathUtils, type Matrix4, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { modelGeometry } from "../solid/box-model.ts";
import { solidMaterial } from "../solid/solid-material.ts";
import { WEAPON_MODELS } from "../weapons/weapon-models.ts";
import { type SoldierPart, soldierModel } from "./soldier-model.ts";
import { type Motion, SoldierRig } from "./soldier-rig.ts";

/** `weapon` is what they hold, null for nothing. */
export type ShownSoldier = { pose: PlayerPose; team: Team; weapon: HandWeapon | null };

const STRIDE_RADIANS_PER_METRE = 3.2;

/** Metres per second at which the legs swing fully. */
const FULL_EFFORT_SPEED = 5;
/** Faster than anyone walks. */
const SPRINT_SPEED = 5.5;
/** How quickly the swing follows a change of speed: this share is left after a second. */
const EASING_LEFT_PER_SECOND = 1e-4;
const FALL_SECONDS = 0.45;
const BLOW_SECONDS = 0.55;
const LOAD_SECONDS = 0.2;

const AT_REST: Motion = { stride: 0, effort: 0, sprint: 0, fall: 0, blow: 1, load: 0, loading: 0 };

/** Draws all soldiers, each kind of body part of a team in one call. */
export class SoldiersView {
  readonly group = new Group();
  readonly #rig = new SoldierRig();
  readonly #material: ShaderMaterial;
  readonly #squads: Readonly<Record<Team, Squad>>;
  readonly #armoury: Armoury;
  #seen = new Map<number, { feet: Position; motion: Motion }>();

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze);
    this.#squads = {
      [Team.allies]: new Squad(Team.allies, this.#material),
      [Team.axis]: new Squad(Team.axis, this.#material),
      [Team.comintern]: new Squad(Team.comintern, this.#material),
    };
    this.#armoury = new Armoury(this.#material);
    this.group.add(...TEAMS.map((team) => this.#squads[team].group), this.#armoury.group);
  }

  /** Lets a soldier strike with what is in their hands. */
  strike(id: number): void {
    const seen = this.#seen.get(id);
    if (seen !== undefined) {
      this.#seen.set(id, { ...seen, motion: { ...seen.motion, blow: 0 } });
    }
  }

  /** Shows exactly these soldiers from the next frame on, `seconds` after the last one. */
  show(soldiers: readonly ShownSoldier[], seconds: number): void {
    for (const squad of Object.values(this.#squads)) {
      squad.clear();
    }
    this.#armoury.clear();
    const seen = new Map<number, { feet: Position; motion: Motion }>();
    for (const { pose, team, weapon } of soldiers) {
      const before = this.#seen.get(pose.id);
      const motion = before === undefined ? AT_REST : nextMotion(before.motion, before.feet, pose, seconds);
      seen.set(pose.id, { feet: pose.feet, motion });
      this.#rig.pose(pose, weapon, motion, {
        part: (part, at) => {
          this.#squads[team].add(part, at);
        },
        weapon: (held, at) => {
          this.#armoury.add(held, at);
        },
      });
    }
    this.#seen = seen;
  }

  dispose(): void {
    for (const squad of Object.values(this.#squads)) {
      squad.dispose();
    }
    this.#armoury.dispose();
    this.#material.dispose();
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
      parachute: meshOf("parachute", 1),
      arm: meshOf("arm", 2),
      thigh: meshOf("thigh", 2),
      shin: meshOf("shin", 2),
    };
  }

  clear(): void {
    for (const mesh of Object.values(this.#meshes)) {
      mesh.count = 0;
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  add(part: SoldierPart, at: Matrix4): void {
    const mesh = this.#meshes[part];
    mesh.setMatrixAt(mesh.count, at);
    mesh.count += 1;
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

function nextMotion(
  motion: Motion,
  from: Position,
  { feet, isAlive, isReloading }: PlayerPose,
  seconds: number,
): Motion {
  if (seconds <= 0) {
    return motion;
  }
  const metres = isAlive ? Math.hypot(feet[0] - from[0], feet[2] - from[2]) : 0;
  const speed = metres / seconds;
  const eased = 1 - EASING_LEFT_PER_SECOND ** seconds;
  const effort = Math.min(1, speed / FULL_EFFORT_SPEED);
  const sprint = speed > SPRINT_SPEED ? 1 : 0;
  return {
    stride: motion.stride + metres * STRIDE_RADIANS_PER_METRE,
    effort: motion.effort + (effort - motion.effort) * eased,
    sprint: motion.sprint + (sprint - motion.sprint) * eased,
    fall: isAlive ? 0 : Math.min(1, motion.fall + seconds / FALL_SECONDS),
    blow: Math.min(1, motion.blow + seconds / BLOW_SECONDS),
    load: MathUtils.clamp(motion.load + ((isReloading ? 1 : -1) * seconds) / LOAD_SECONDS, 0, 1),
    loading: isReloading ? motion.loading + seconds : 0,
  };
}
