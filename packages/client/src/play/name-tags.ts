import type { PicturePlace } from "../scene/world-view.ts";

/** `isEnemy` is for the sign over somebody whom a sniper has marked. */
export type NameTag = { id: number; name: string; place: PicturePlace; isEnemy: boolean };

/** Names over the picture. They are moved every frame, so they are kept out of the page's components. */
export class NameTags {
  readonly #container: HTMLElement;
  readonly #elements = new Map<number, HTMLElement>();

  constructor(container: HTMLElement) {
    this.#container = container;
  }

  /** Shows exactly these names. */
  show(tags: readonly NameTag[]): void {
    const { clientWidth, clientHeight } = this.#container;
    for (const { id, name, place, isEnemy } of tags) {
      const element = this.#elements.get(id) ?? this.#add(id);
      if (element.textContent !== name) {
        element.textContent = name;
      }
      element.classList.toggle("marked", isEnemy);
      const [x, y] = [Math.round(place.x * clientWidth), Math.round(place.y * clientHeight)];
      element.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
    }
    for (const [id, element] of this.#elements) {
      if (!tags.some((tag) => tag.id === id)) {
        element.remove();
        this.#elements.delete(id);
      }
    }
  }

  #add(id: number): HTMLElement {
    const element = document.createElement("span");
    this.#container.append(element);
    this.#elements.set(id, element);
    return element;
  }
}
