/** Pixels between two sizes that are told apart. */
const STEP = 1;
const LEAST_GAP = 3;

/** Four lines that open as far as a shot may stray. They move every frame, so they are no component. */
export class Crosshair {
  readonly #element: HTMLElement;
  #gap = 0;

  constructor(element: HTMLElement) {
    this.#element = element;
  }

  /** `share` is how far a shot may stray, in shares of the picture's height. Hides the lines when it is null. */
  show(share: number | null): void {
    this.#element.hidden = share === null;
    const gap = Math.max(LEAST_GAP, Math.round(((share ?? 0) * innerHeight) / STEP) * STEP);
    if (gap !== this.#gap) {
      this.#gap = gap;
      this.#element.style.setProperty("--gap", `${gap}px`);
    }
  }
}
