/** What a click means something to. */
const CLICKABLE = "button, label";
/** Marks what the pointer is on, as `:hover` follows only the pointer of the browser. */
const POINTED = "data-pointed";
/** Where it lies at first, in shares of the page: beside the map, on the choices. */
const START = { x: 0.66, y: 0.5 } as const;

/**
 * A pointer for what lies over the picture while the browser's own is locked to it. Letting that one go would show the
 * room, and browsers let nobody lock it again right after that.
 */
export class Pointer {
  readonly #element: HTMLElement;
  /** Where its tip is, in pixels of the page. Null until it is needed first. */
  #tip: { x: number; y: number } | null = null;
  #target: HTMLElement | null = null;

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
      this.move(0, 0);
    } else {
      this.#pointAt(null);
    }
  }

  move(right: number, down: number): void {
    const { x, y } = this.#tip ?? { x: innerWidth * START.x, y: innerHeight * START.y };
    this.#tip = { x: within(x + right, innerWidth), y: within(y + down, innerHeight) };
    this.#element.style.translate = `${this.#tip.x}px ${this.#tip.y}px`;
    this.#pointAt(this.#under(this.#tip));
  }

  click(): void {
    // Something else may lie there since the pointer was moved.
    this.move(0, 0);
    this.#target?.click();
  }

  #under({ x, y }: { x: number; y: number }): HTMLElement | null {
    return document.elementFromPoint(x, y)?.closest<HTMLElement>(CLICKABLE) ?? null;
  }

  #pointAt(target: HTMLElement | null): void {
    if (target !== this.#target) {
      this.#target?.removeAttribute(POINTED);
      target?.setAttribute(POINTED, "");
      this.#target = target;
    }
  }
}

function within(place: number, size: number): number {
  return Math.min(size - 1, Math.max(0, place));
}
