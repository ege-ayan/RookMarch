import { MathUtils, Object3D, Vector3 } from "three";

const DOWN = new Vector3(0, -1, 0);

/** Two bones and the joint between them, such as an arm with its elbow. */
export class Limb {
  readonly upper = new Object3D();
  readonly lower = new Object3D();
  readonly #lengths: readonly [upper: number, lower: number];
  readonly #along = new Vector3();
  readonly #bend = new Vector3();
  readonly #joint = new Vector3();

  /** Both bones hang down from their joints and are placed in `space`. */
  constructor(space: Object3D, lengths: readonly [upper: number, lower: number]) {
    this.#lengths = lengths;
    space.add(this.upper, this.lower);
  }

  /** Reaches from one place for another, or as far as it can. The joint between points along `pole`. */
  reach(from: Vector3, to: Vector3, pole: Vector3): void {
    const [upper, lower] = this.#lengths;
    this.#along.subVectors(to, from);
    const distance = MathUtils.clamp(this.#along.length(), Math.abs(upper - lower) + 0.4, upper + lower - 0.02);
    this.#along.normalize();
    // How far along the way the joint is, and how far beside it.
    const share = (distance ** 2 + upper ** 2 - lower ** 2) / (2 * distance);
    this.#bend.copy(pole).addScaledVector(this.#along, -pole.dot(this.#along)).normalize();
    this.#joint
      .copy(from)
      .addScaledVector(this.#along, share)
      .addScaledVector(this.#bend, Math.sqrt(Math.max(0, upper ** 2 - share ** 2)));
    this.upper.position.copy(from);
    this.upper.quaternion.setFromUnitVectors(DOWN, this.#bend.subVectors(this.#joint, from).normalize());
    this.lower.position.copy(this.#joint);
    this.#along.multiplyScalar(distance).add(from).sub(this.#joint).normalize();
    this.lower.quaternion.setFromUnitVectors(DOWN, this.#along);
  }
}
