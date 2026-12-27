import type { PicturePlace } from "../scene/world-view.ts";

/** A sign over the picture, such as where a gun points. It is moved every frame, so it is no component. */
export class Mark {
  readonly #element: HTMLElement;

  constructor(element: HTMLElement) {
    this.#element = element;
  }

  /** Hides the sign when `place` is null. `loaded` is how far its weapon is loaded, from 0 to 1, null when it is. */
  show(place: PicturePlace | null, loaded: number | null): void {
    this.#element.hidden = place === null;
    this.#element.classList.toggle("loading", loaded !== null);
    this.#element.style.setProperty("--loaded", `${loaded ?? 1}`);
    if (place !== null) {
      const [x, y] = [place.x * innerWidth, place.y * innerHeight].map(Math.round);
      this.#element.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    }
  }
}
