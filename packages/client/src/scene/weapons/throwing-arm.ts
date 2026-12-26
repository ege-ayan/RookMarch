import type { ThrownWeapon } from "@rookmarch/shared/combat/arsenal";
import { THROW_TICKS } from "@rookmarch/shared/combat/soldier";
import type { Team } from "@rookmarch/shared/team";
import { Group, MathUtils, type ShaderMaterial } from "three";

import type { ModelBox } from "../solid/box-model.ts";
import { ModelShelf } from "../solid/model-shelf.ts";
import { type Place, SKIN, SLEEVES } from "./holds.ts";
import { thrownModel } from "./thrown-models.ts";
import { WEAPON_VOXEL_METRES } from "./weapon-models.ts";

/** Where the throwing hand comes from, waits, and lets go, in metres from the eyes. */
const THROW = {
  below: { x: -0.34, y: -0.6, z: -0.5 },
  ready: { x: -0.36, y: -0.13, z: -0.62 },
  through: { x: -0.12, y: -0.5, z: -0.9 },
} as const satisfies Record<string, Place>;

/** What a soldier throws, and how many ticks are left of it. */
export type Throw = { weapon: ThrownWeapon | null; team: Team; ticksLeft: number };

/** The hand that throws. What is in it is a model of its own, as it leaves the hand. */
export class ThrowingArm {
  readonly group = new Group();
  readonly #arms: ModelShelf;
  readonly #things: ModelShelf;

  constructor(material: ShaderMaterial) {
    this.#arms = new ModelShelf(this.group, material);
    this.#things = new ModelShelf(this.group, material);
    this.group.scale.setScalar(WEAPON_VOXEL_METRES);
  }

  /** Lifts what is thrown, holds it, and throws it. */
  show({ weapon, team, ticksLeft }: Throw): void {
    const { all, released } = THROW_TICKS;
    const isLifting = ticksLeft >= released;
    this.group.visible = ticksLeft > 0 && weapon !== null;
    this.#arms.show(`${team}`, () => armModel(SLEEVES[team]));
    if (weapon !== null && isLifting) {
      this.#things.show(`${team} ${weapon}`, () => thrownModel(weapon, team));
    } else {
      this.#things.hide();
    }
    const share = isLifting ? (all - ticksLeft) / (all - released) : 1 - ticksLeft / released;
    const [from, to] = isLifting ? [THROW.below, THROW.ready] : [THROW.ready, THROW.through];
    const done = isLifting ? MathUtils.smoothstep(share, 0, 1) : Math.min(1, share * 2.2);
    const at = (axis: "x" | "y" | "z"): number => MathUtils.lerp(from[axis], to[axis], done);
    this.group.position.set(at("x"), at("y"), at("z"));
    this.group.rotation.set(isLifting ? 0.5 * done : 0.5 - 1.9 * done, 0, -0.25);
  }

  dispose(): void {
    this.#arms.dispose();
    this.#things.dispose();
  }
}

function armModel(sleeve: string): ModelBox[] {
  return [
    { from: [-2, -2.4, -2], to: [2, 2, 2.4], color: SKIN },
    { from: [-2.6, -8, 0.4], to: [2.6, -1.6, 6], color: sleeve },
    { from: [-3, -16, 3], to: [3, -7, 10], color: sleeve },
  ];
}
