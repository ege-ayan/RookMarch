import type { PicturePlace } from "../scene/world-view.ts";

/** A sign over the picture, such as where a gun points. It is moved every frame, so it is no component. */
export class Mark {
  readonly #element: HTMLElement;

  constructor(element: HTMLElement) {
    this.#element = element;
  }

  /** Hides the sign when `place` is null. `isLoading` is whether the weapon it stands for has to wait. */
  show(place: PicturePlace | null, isLoading: boolean): void {
    this.#element.hidden = place === null;
    this.#element.classList.toggle("loading", isLoading);
    if (place !== null) {
      const [x, y] = [place.x * innerWidth, place.y * innerHeight].map(Math.round);
      this.#element.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    }
  }
}
