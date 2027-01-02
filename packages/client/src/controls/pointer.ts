/** What a click means something to. */
const CLICKABLE = "button, label";
/** Marks what the pointer is on, as `:hover` follows only the pointer of the browser. */
const POINTED = "data-pointed";
/** Where the keys stay with what has opened it, and would close it as soon as they went elsewhere. */
const OPENED = "[role=listbox]";
/** Where it lies at first, in shares of the page: beside the map, on the choices. */
const START = { x: 0.66, y: 0.5 } as const;

/**
 * How many pixels it goes for each that the mouse has moved: more, the quicker that was, in pixels per millisecond. A
 * locked mouse is not accelerated by the system, and would crawl across the page.
 */
const HASTE = { least: 1.6, most: 4, fullSpeed: 1.6 } as const;
/** After a longer pause nobody knows how quick a movement was. In milliseconds. */
const PAUSE = { shortest: 4, longest: 40 } as const;

/** How the mouse has moved, and when that was told, in milliseconds. */
export type Movement = { right: number; down: number; at: number };

/**
 * A pointer for what lies over the picture while the browser's own is locked to it. Letting that one go would show the
 * room, and browsers let nobody lock it again right after that.
 */
export class Pointer {
  readonly #element: HTMLElement;
  /** Where its tip is, in pixels of the page. Null until it is needed first. */
  #tip: { x: number; y: number } | null = null;
  #target: HTMLElement | null = null;
  #movedAt = 0;
  /** Multiplies how far it goes: less for a mouse that tells of many steps an inch. */
  haste = 1;

  constructor(element: HTMLElement) {
    this.#element = element;
  }

  get isShown(): boolean {
    return !this.#element.hasAttribute("hidden");
  }

  show(isShown: boolean): void {
    if (isShown === this.isShown) {
      return;
    }
    this.#element.hidden = !isShown;
    if (isShown) {
      this.#move(0, 0);
    } else {
      this.#pointAt(null);
    }
  }

  follow({ right, down, at }: Movement): void {
    const pause = Math.min(PAUSE.longest, Math.max(PAUSE.shortest, at - this.#movedAt));
    this.#movedAt = at;
    const share = Math.min(1, Math.hypot(right, down) / pause / HASTE.fullSpeed);
    const haste = this.haste * (HASTE.least + (HASTE.most - HASTE.least) * share);
    this.#move(right * haste, down * haste);
  }

  #move(right: number, down: number): void {
    const { x, y } = this.#tip ?? { x: innerWidth * START.x, y: innerHeight * START.y };
    this.#tip = { x: within(x + right, innerWidth), y: within(y + down, innerHeight) };
    this.#element.style.translate = `${this.#tip.x}px ${this.#tip.y}px`;
    this.#pointAt(this.#under(this.#tip));
  }

  /** Where its tip is, in pixels of the page. Null until it was shown. */
  get tip(): { x: number; y: number } | null {
    return this.#tip;
  }

  /** False when there is nothing under it to click on. */
  click(): boolean {
    // Something else may lie there since the pointer was moved.
    this.#move(0, 0);
    const target = this.#target;
    if (target?.closest(OPENED) === null) {
      target.focus();
    }
    target?.click();
    return target !== null;
  }

  #under({ x, y }: { x: number; y: number }): HTMLElement | null {
    return document.elementFromPoint(x, y)?.closest<HTMLElement>(CLICKABLE) ?? null;
  }

  #pointAt(target: HTMLElement | null): void {
    if (target !== this.#target) {
      this.#target?.removeAttribute(POINTED);
      target?.setAttribute(POINTED, "");
      // For whoever shows more about what is pointed at. It goes no further, as the game follows the mouse itself.
      target?.dispatchEvent(new MouseEvent("mousemove", { bubbles: false }));
      this.#target = target;
    }
  }
}

function within(place: number, size: number): number {
  return Math.min(size - 1, Math.max(0, place));
}
