/** Something in the picture that has a name, in pixels from the top left. */
export type Callout = { id: string; name: string; color: string; x: number; y: number };

type Label = { element: HTMLElement; line: SVGPolylineElement; dot: SVGCircleElement; isLeft: boolean; y: number };

const SVG = "http://www.w3.org/2000/svg";
/** How far names stay from the edge and from each other, and how far a line goes before it bends, in pixels. */
const SPACE = { edge: 12, between: 6, bend: 18 } as const;
/** Something has to be so far on the other side, as a share of the width, before its name goes there too. */
const SLACK = 0.06;
/** How much of its way a name goes in a second. */
const PER_SECOND = 7;

/** Names on both sides of a picture, with a line from each to what it is the name of. */
export class Callouts {
  readonly #home: HTMLElement;
  readonly #lines: SVGSVGElement;
  readonly #labels = new Map<string, Label>();

  constructor(home: HTMLElement) {
    this.#home = home;
    this.#lines = document.createElementNS(SVG, "svg");
    home.append(this.#lines);
  }

  /** Shows only these, `seconds` after the last time. */
  show(callouts: readonly Callout[], seconds: number): void {
    const { clientWidth: width, clientHeight: height } = this.#home;
    const ids = new Set(callouts.map(({ id }) => id));
    for (const [id, label] of this.#labels) {
      if (!ids.has(id)) {
        this.#remove(id, label);
      }
    }
    const placed = callouts.map((callout) => ({ callout, label: this.#labelOf(callout, width) }));
    for (const isLeft of [true, false]) {
      const column = placed
        .filter(({ label }) => label.isLeft === isLeft)
        .toSorted((one, other) => one.callout.y - other.callout.y);
      const heights = column.map(({ label }) => label.element.offsetHeight + SPACE.between);
      const wanted = spread(
        column.map(({ callout }, index) => callout.y - (heights[index] ?? 0) / 2),
        heights,
        height,
      );
      for (const [index, { callout, label }] of column.entries()) {
        const y = wanted[index] ?? callout.y;
        label.y += (y - label.y) * (Number.isNaN(label.y) ? 1 : Math.min(1, seconds * PER_SECOND));
        label.y = Number.isNaN(label.y) ? y : label.y;
        draw(label, callout, width);
      }
    }
  }

  #labelOf({ id, name, color, x }: Callout, width: number): Label {
    const known = this.#labels.get(id);
    if (known !== undefined) {
      const middle = width / 2 + (known.isLeft ? SLACK : -SLACK) * width;
      const isLeft = x < middle;
      if (isLeft !== known.isLeft) {
        known.isLeft = isLeft;
        known.y = Number.NaN;
      }
      return known;
    }
    const element = document.createElement("span");
    element.textContent = name;
    element.style.setProperty("--color", color);
    const line = document.createElementNS(SVG, "polyline");
    const dot = document.createElementNS(SVG, "circle");
    dot.setAttribute("r", "4");
    for (const one of [line, dot]) {
      one.style.setProperty("--color", color);
      this.#lines.append(one);
    }
    this.#home.append(element);
    const label = { element, line, dot, isLeft: x < width / 2, y: Number.NaN };
    this.#labels.set(id, label);
    return label;
  }

  #remove(id: string, { element, line, dot }: Label): void {
    for (const one of [element, line, dot]) {
      one.remove();
    }
    this.#labels.delete(id);
  }
}

/** Moves whatever would lie on top of each other apart, but not out of the picture. */
export function spread(wanted: readonly number[], heights: readonly number[], room: number): number[] {
  const tops: number[] = [];
  let free = SPACE.edge;
  for (const [index, top] of wanted.entries()) {
    const placed = Math.max(free, top);
    tops.push(placed);
    free = placed + (heights[index] ?? 0);
  }
  let end = room - SPACE.edge;
  for (let index = tops.length - 1; index >= 0; index -= 1) {
    const top = Math.min(tops[index] ?? 0, end - (heights[index] ?? 0));
    tops[index] = top;
    end = top;
  }
  return tops;
}

function draw({ element, line, dot, isLeft, y }: Label, { x, y: at }: Callout, width: number): void {
  const wide = element.offsetWidth;
  const left = isLeft ? SPACE.edge : width - SPACE.edge - wide;
  element.style.transform = `translate(${left}px, ${y}px)`;
  const from = isLeft ? left + wide : left;
  const bend = from + (isLeft ? SPACE.bend : -SPACE.bend);
  const middle = y + element.offsetHeight / 2;
  line.setAttribute("points", `${from},${middle} ${bend},${middle} ${x},${at}`);
  dot.setAttribute("cx", String(x));
  dot.setAttribute("cy", String(at));
}
