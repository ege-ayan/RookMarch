import type { PicturePlace } from "../scene/world-view.ts";
import { type Box, raisedTags } from "./tag-places.ts";
import { writtenBoxes } from "./written.ts";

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
  /** A friend who cannot get up without help. */
  calling: "calling",
  callingToTheLeft: "calling left",
  callingToTheRight: "calling right",
  supply: "supply",
  /** Something that somebody has pointed out. It stays at the edge like people. */
  beacon: "beacon",
  beaconToTheLeft: "beacon left",
  beaconToTheRight: "beacon right",
} as const;
export type TagLook = (typeof TagLook)[keyof typeof TagLook];

export type NameTag = { id: number; name: string; place: PicturePlace; look: TagLook };

type Size = { width: number; height: number };
/** `size` is null until it is measured. */
type Shown = { element: HTMLElement; size: Size | null };

const FRAMES_PER_READING = 12;

/** Names over the picture. They are moved every frame, so they are kept out of the page's components. */
export class NameTags {
  readonly #container: HTMLElement;
  readonly #elements = new Map<number, Shown>();
  #written: readonly Box[] = [];
  #framesToReading = 0;
  /** Of the picture when the names were measured, as they grow with it. */
  #measuredIn: Size = { width: 0, height: 0 };

  constructor(container: HTMLElement) {
    this.#container = container;
  }

  /** Shows exactly these names. */
  show(tags: readonly NameTag[]): void {
    this.#read(tags.length > 0);
    for (const tag of tags) {
      this.#write(tag);
    }
    const { clientWidth, clientHeight } = this.#container;
    this.#fitTo({ width: clientWidth, height: clientHeight });
    const wanted = tags.map(({ id, place, look }) => {
      const { width, height } = this.#sizeOf(id);
      const [x, y] = [Math.round(place.x * clientWidth), Math.round(place.y * clientHeight)];
      return {
        id,
        box: {
          left: look === TagLook.marked ? x - width / 2 : within(x, width, clientWidth),
          top: y - height,
          width,
          height,
        },
        isMinor: look === TagLook.supply,
        look,
      };
    });
    // The sign over an enemy shows the very place.
    const raised = raisedTags(
      wanted.filter(({ look }) => look !== TagLook.marked),
      this.#written,
    );
    for (const { id, box } of wanted) {
      const up = raised.get(id) ?? (raised.has(id) ? null : 0);
      const element = this.#elements.get(id)?.element;
      if (element !== undefined) {
        element.style.visibility = up === null ? "hidden" : "";
        element.style.transform = `translate(${Math.round(box.left)}px, ${Math.round(box.top - (up ?? 0))}px)`;
      }
    }
    for (const [id, { element }] of this.#elements) {
      if (!tags.some((tag) => tag.id === id)) {
        element.remove();
        this.#elements.delete(id);
      }
    }
  }

  /** Looks now and then what else is written on the page. Every frame would take too long. */
  #read(isNeeded: boolean): void {
    this.#framesToReading -= 1;
    if (isNeeded && this.#framesToReading <= 0) {
      this.#framesToReading = FRAMES_PER_READING;
      this.#written = writtenBoxes(this.#container);
    }
  }

  #fitTo({ width, height }: Size): void {
    if (width === this.#measuredIn.width && height === this.#measuredIn.height) {
      return;
    }
    this.#measuredIn = { width, height };
    for (const shown of this.#elements.values()) {
      shown.size = null;
    }
  }

  #write({ id, name, look }: NameTag): void {
    const shown = this.#elements.get(id) ?? this.#add(id);
    const { element } = shown;
    if (element.textContent !== name || element.className !== look) {
      element.textContent = name;
      element.className = look;
      shown.size = null;
    }
  }

  /** Measured only once for the same words, as that makes the browser lay out the page. */
  #sizeOf(id: number): Size {
    const shown = this.#elements.get(id);
    if (shown === undefined) {
      return { width: 0, height: 0 };
    }
    shown.size ??= { width: shown.element.offsetWidth, height: shown.element.offsetHeight };
    return shown.size;
  }

  #add(id: number): Shown {
    const element = document.createElement("span");
    const shown = { element, size: null };
    this.#container.append(element);
    this.#elements.set(id, shown);
    return shown;
  }
}

/** Where a tag around `x` begins, so that no word of it is cut off at the edge of the picture. */
function within(x: number, width: number, pictureWidth: number): number {
  return Math.max(0, Math.min(x - width / 2, pictureWidth - width));
}
