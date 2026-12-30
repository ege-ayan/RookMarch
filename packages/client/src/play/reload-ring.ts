/** From here on a reload that ends was not broken off. */
const DONE_SHARE = 0.9;
const POP: Keyframe[] = [
  { opacity: 1, scale: 1 },
  { opacity: 0, scale: 1.4 },
];
const POP_MS = 220;

/** Closes around the crosshair while the weapon is loaded. It moves every frame, so it is no component. */
export class ReloadRing {
  readonly #element: HTMLElement;
  #loaded: number | null = null;

  constructor(element: HTMLElement) {
    this.#element = element;
  }

  /** `loaded` is from 0 to 1, or null when there is nothing to wait for. */
  show(loaded: number | null): void {
    const before = this.#loaded;
    this.#loaded = loaded;
    if (loaded !== null) {
      this.#element.hidden = false;
      this.#fill(loaded);
    } else if (before !== null && before > DONE_SHARE) {
      this.#pop();
    } else if (before !== null) {
      this.#element.hidden = true;
    }
  }

  #fill(share: number): void {
    this.#element.style.setProperty("--loaded", `${share}`);
    this.#element.ariaValueNow = `${Math.round(share * 100)}`;
  }

  /** The weapon is ready, which its holder sees without looking there. */
  #pop(): void {
    this.#fill(1);
    this.#element.animate(POP, POP_MS).onfinish = (): void => {
      this.#element.hidden = this.#loaded === null;
    };
  }
}
