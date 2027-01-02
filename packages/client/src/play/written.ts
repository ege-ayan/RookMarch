import type { Box } from "./tag-places.ts";

/** Whatever has these classes has no words in it, but must not be covered either. */
const PICTURES = "canvas.map";

/** Where anything is written on the page, except within this element. */
export function writtenBoxes(except: HTMLElement): Box[] {
  const words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const boxes: Box[] = Array.from(document.querySelectorAll(PICTURES), (picture) => picture.getBoundingClientRect());
  while (words.nextNode() !== null) {
    const { currentNode: node } = words;
    const isWritten = (node.textContent?.trim().length ?? 0) > 0 && !except.contains(node);
    if (
      isWritten &&
      node.parentElement?.checkVisibility({ opacityProperty: true, visibilityProperty: true }) === true
    ) {
      range.selectNodeContents(node);
      boxes.push(...range.getClientRects());
    }
  }
  return boxes.filter(({ width, height }) => width > 0 && height > 0);
}
