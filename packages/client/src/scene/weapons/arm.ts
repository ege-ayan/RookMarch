import type { Team } from "@rookmarch/shared/team";
import { Group, type Quaternion, type ShaderMaterial, Vector3 } from "three";

import type { ModelBox } from "../solid/box-model.ts";
import { ModelShelf } from "../solid/model-shelf.ts";
import { SKIN, SLEEVES } from "./holds.ts";
import { WEAPON_VOXEL_METRES } from "./weapon-models.ts";

const KNUCKLES = "#b5855f";

/** Which arm it is: also the side that the elbow points to. */
export const LEFT = -1;
export const RIGHT = 1;
type Side = typeof LEFT | typeof RIGHT;

/** Where the shoulders are, in metres from the eyes. They are out of sight, so an arm never ends in the picture. */
const SHOULDER = { across: 0.21, up: -0.33, ahead: 0.12 } as const;
/** Half an arm is never shorter than this, in metres. For what is further away it is drawn a little longer. */
const LEAST_HALF = 0.3;
/** How far the arm is bent at least, as a share of its length. */
const SLACK = 1.03;
const FORWARD = new Vector3(0, 0, 1);

/** One arm of whoever plays. It reaches from the shoulder to wherever its hand is, with a bent elbow. */
export class Arm {
  readonly group = new Group();
  readonly #hand = new Group();
  readonly #forearm = new Group();
  readonly #upperArm = new Group();
  readonly #shelves: readonly ModelShelf[];
  readonly #shoulder: Vector3;
  readonly #pole: Vector3;
  readonly #side: Side;
  readonly #wrist = new Vector3();
  readonly #elbow = new Vector3();
  readonly #along = new Vector3();
  readonly #bend = new Vector3();

  constructor(side: Side, material: ShaderMaterial) {
    this.#side = side;
    this.#shoulder = new Vector3(side * SHOULDER.across, SHOULDER.up, SHOULDER.ahead);
    this.#pole = new Vector3(side * 0.55, -1, 0.1);
    this.#shelves = [this.#hand, this.#forearm, this.#upperArm].map((part) => new ModelShelf(part, material));
    this.#hand.scale.setScalar(WEAPON_VOXEL_METRES);
    this.group.add(this.#hand, this.#forearm, this.#upperArm);
  }

  /** `hand` is the middle of the fist, in metres from the eyes, and `turn` how it is turned. */
  reach(team: Team, hand: Vector3, turn: Quaternion): void {
    const sleeve = SLEEVES[team];
    const models = [() => fist(this.#side), () => forearm(sleeve), () => upperArm(sleeve)];
    for (const [index, shelf] of this.#shelves.entries()) {
      shelf.show(`${team}`, models[index] ?? (() => []));
    }
    this.#hand.position.copy(hand);
    this.#hand.quaternion.copy(turn);
    this.#wrist.copy(hand);
    this.#along.subVectors(this.#shoulder, this.#wrist);
    const distance = this.#along.length();
    const half = Math.max(LEAST_HALF, (distance / 2) * SLACK);
    this.#along.divideScalar(distance);
    this.#bend.copy(this.#pole).addScaledVector(this.#along, -this.#pole.dot(this.#along)).normalize();
    this.#elbow
      .copy(this.#wrist)
      .addScaledVector(this.#along, distance / 2)
      .addScaledVector(this.#bend, Math.sqrt(half ** 2 - (distance / 2) ** 2));
    stretch(this.#forearm, this.#wrist, this.#elbow);
    stretch(this.#upperArm, this.#elbow, this.#shoulder);
  }

  dispose(): void {
    for (const shelf of this.#shelves) {
      shelf.dispose();
    }
  }
}

/** Lays a limb, which is one unit long, from one joint to the other. */
function stretch(limb: Group, from: Vector3, to: Vector3): void {
  const along = new Vector3().subVectors(to, from);
  const metres = along.length();
  limb.position.copy(from);
  limb.quaternion.setFromUnitVectors(FORWARD, along.divideScalar(metres));
  limb.scale.set(WEAPON_VOXEL_METRES, WEAPON_VOXEL_METRES, metres);
}

/** A fist around something that runs from front to back, in voxels from its middle. */
function fist(side: Side): ModelBox[] {
  const fingers = [-1.6, -0.75, 0.1, 0.95].map((z): ModelBox => {
    const [near, far] = side === RIGHT ? [-1.85, 0.4] : [-0.4, 1.85];
    return { from: [near, -1.5, z], to: [far, 1.25, z + 0.7], color: KNUCKLES };
  });
  const thumb = side === RIGHT ? ([1, 0.6, -2.3] as const) : ([-1.9, 0.6, -2.3] as const);
  return [
    { from: [-1.6, -1.7, -1.7], to: [1.6, 1.4, 1.75], color: SKIN },
    ...fingers,
    { from: thumb, to: [thumb[0] + 0.9, 1.6, 0.4], color: SKIN },
  ];
}

/** Across it is measured in voxels, and along it in shares of its length, from the wrist on. */
function forearm(sleeve: string): ModelBox[] {
  return [
    { from: [-1.35, -1.35, 0], to: [1.35, 1.35, 0.2], color: SKIN },
    { from: [-2.15, -2.15, 0.16], to: [2.15, 2.15, 0.25], color: sleeve },
    { from: [-1.9, -1.9, 0.24], to: [1.9, 1.9, 0.62], color: sleeve },
    { from: [-2.2, -2.2, 0.6], to: [2.2, 2.2, 1.03], color: sleeve },
  ];
}

function upperArm(sleeve: string): ModelBox[] {
  return [{ from: [-2.5, -2.5, -0.03], to: [2.5, 2.5, 1], color: sleeve }];
}
