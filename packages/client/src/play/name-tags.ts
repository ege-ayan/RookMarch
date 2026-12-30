import type { PicturePlace } from "../scene/world-view.ts";

/** What a tag looks like, which is also the class of its element. */
export const TagLook = {
  plain: "",
  /** The sign over an enemy whom a sniper has marked. */
  marked: "marked",
  freeZone: "zone free",
  ownZone: "zone ours",
  enemyZone: "zone theirs",
  /** People on the same team, whose names stay at the edge of the picture when they are out of sight. */
  person: "person",
  personToTheLeft: "person left",
  personToTheRight: "person right",
  supply: "supply",
  /** Something that somebody has pointed out. It stays at the edge like people. */
  beacon: "beacon",
  beaconToTheLeft: "beacon left",
  beaconToTheRight: "beacon right",
} as const;
export type TagLook = (typeof TagLook)[keyof typeof TagLook];

export type NameTag = { id: number; name: string; place: PicturePlace; look: TagLook };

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
    for (const { id, name, place, look } of tags) {
      const element = this.#elements.get(id) ?? this.#add(id);
      if (element.textContent !== name) {
        element.textContent = name;
      }
      if (element.className !== look) {
        element.className = look;
      }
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
