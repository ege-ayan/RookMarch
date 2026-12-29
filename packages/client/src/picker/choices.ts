/** Something to choose. Its name is its own among all that there are to choose from. */
export type Choice<Value> = {
  value: Value;
  name: string;
  /** What there is to say about it in a few words. */
  note?: string;
  /** Addresses of pictures. More than one share the place of one. */
  pictures?: readonly string[];
  /** For the class of whatever shows it. */
  tone?: string;
};

/** Choices that belong together. */
export type ChoiceGroup<Value> = { name: string | null; choices: readonly Choice<Value>[] };

/** Choices that need no order but their own. */
export function ungrouped<Value>(choices: readonly Choice<Value>[]): ChoiceGroup<Value>[] {
  return [{ name: null, choices }];
}

/** Where something is on the screen, in pixels. */
export type Box = { left: number; top: number; width: number; height: number };

/** The keys that do something while choices are open. A letter leads to what begins with it. */
export const Key = {
  close: "Escape",
  enter: "Enter",
  space: " ",
  first: "Home",
  last: "End",
  right: "ArrowRight",
  left: "ArrowLeft",
  down: "ArrowDown",
  up: "ArrowUp",
} as const;

/** Which choice comes next when a key is pressed on one of them. Null for a key that leads nowhere. */
export function nextChoice(key: string, now: number, boxes: readonly Box[]): number | null {
  const last = boxes.length - 1;
  switch (key) {
    case Key.first:
      return 0;
    case Key.last:
      return last;
    case Key.right:
      return Math.min(last, now + 1);
    case Key.left:
      return Math.max(0, now - 1);
    case Key.down:
      return inNextRow(now, 1, boxes);
    case Key.up:
      return inNextRow(now, -1, boxes);
    default:
      return null;
  }
}

/** The nearest one in the row above or below, or the same where there is none. */
function inNextRow(now: number, way: 1 | -1, boxes: readonly Box[]): number {
  const from = boxes[now];
  if (from === undefined) {
    return 0;
  }
  const beyond = boxes
    .map((box, index) => ({ index, down: (box.top - from.top) * way, aside: Math.abs(middleOf(box) - middleOf(from)) }))
    .filter(({ down }) => down > from.height / 2)
    .toSorted((one, other) => one.down - other.down || one.aside - other.aside);
  return beyond[0]?.index ?? now;
}

function middleOf({ left, width }: Box): number {
  return left + width / 2;
}

/** The next choice whose name begins with a letter, after the one that is pointed at. */
export function choiceWith(letter: string, now: number, names: readonly string[]): number | null {
  const order = names.map((_, index) => (now + 1 + index) % names.length);
  const wanted = letter.toLowerCase();
  return order.find((index) => names[index]?.toLowerCase().startsWith(wanted) === true) ?? null;
}

/** How far a panel stays away from the edge of the window and from what has opened it, in pixels. */
const GAP = { edge: 8, opener: 4 } as const;

/** Where a panel goes: below what has opened it, or above where there is more room for it. */
export function placeFor(
  opener: Box,
  panel: Pick<Box, "width" | "height">,
  window: Pick<Box, "width" | "height">,
): { left: number; top: number; height: number } {
  const below = opener.top + opener.height + GAP.opener;
  const roomBelow = window.height - GAP.edge - below;
  const roomAbove = opener.top - GAP.opener - GAP.edge;
  const isBelow = panel.height <= roomBelow || roomBelow >= roomAbove;
  const height = Math.min(panel.height, isBelow ? roomBelow : roomAbove);
  const farthest = window.width - GAP.edge - panel.width;
  return {
    left: Math.max(GAP.edge, Math.min(opener.left, farthest)),
    top: isBelow ? below : opener.top - GAP.opener - height,
    height,
  };
}
