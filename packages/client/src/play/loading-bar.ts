/** Fills up under the crosshair while the weapon is loaded. It moves every frame, so it is no component. */
export class LoadingBar {
  readonly #element: HTMLElement;

  constructor(element: HTMLElement) {
    this.#element = element;
  }

  /** `loaded` is from 0 to 1, or null when there is nothing to wait for. */
  show(loaded: number | null, secondsLeft: number): void {
    this.#element.hidden = loaded === null;
    if (loaded !== null) {
      this.#element.style.setProperty("--loaded", `${loaded}`);
      this.#element.ariaValueNow = `${Math.round(loaded * 100)}`;
      this.#element.dataset["left"] = secondsLeft.toFixed(1);
    }
  }
}
