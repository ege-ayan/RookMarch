/** Springs are worked out in steps this short, whatever the frame rate, or stiff ones would fly apart. */
const LONGEST_STEP = 1 / 240;
/** After a longer pause only so much of it is made up for. */
const LONGEST_FRAME = 0.1;

/** Something that swings back to where it belongs, and a little beyond. */
export class Spring {
  value = 0;
  #velocity = 0;
  readonly #stiffness: number;
  readonly #damping: number;

  /** It swings `hertz` times a second. With a `damping` of 1 it comes to rest without swinging at all. */
  constructor(hertz: number, damping: number) {
    const turns = hertz * Math.PI * 2;
    this.#stiffness = turns ** 2;
    this.#damping = 2 * damping * turns;
  }

  /** Gives it a push, in units per second. */
  push(velocity: number): void {
    this.#velocity += velocity;
  }

  /** Lets it swing for so long around the place where it belongs now. */
  advance(target: number, seconds: number): number {
    let left = Math.min(seconds, LONGEST_FRAME);
    while (left > 0) {
      const step = Math.min(left, LONGEST_STEP);
      this.#velocity += ((target - this.value) * this.#stiffness - this.#velocity * this.#damping) * step;
      this.value += this.#velocity * step;
      left -= step;
    }
    return this.value;
  }
}
