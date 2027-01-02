/** A part of the picture, in pixels from its top left. */
export type Box = { left: number; top: number; width: number; height: number };

/** A tag that wants to be there. Whoever is `minor` gives way to what is written on the screen by not being seen. */
export type WantedTag = { id: number; box: Box; isMinor: boolean };

/** Between two tags, in pixels. */
const GAP = 2;
/** A tag that would have to go up further than this many times its height is left out. */
const MOST_ROWS = 6;

/**
 * How far up each tag has to go so that none lies on another or on anything else that is written, in pixels.
 * Null for one that is better not seen. People go before things, and always in the same order, or names would
 * change places all the time.
 */
export function raisedTags(tags: readonly WantedTag[], taken: readonly Box[]): ReadonlyMap<number, number | null> {
  const raised = new Map<number, number | null>();
  const placed: Box[] = [];
  const inOrder = tags.toSorted((one, other) => Number(other.id >= 0) - Number(one.id >= 0) || one.id - other.id);
  for (const { id, box, isMinor } of inOrder) {
    const isHidden = isMinor && taken.some((other) => touches(box, other));
    const place = isHidden ? null : freePlace(box, [...taken, ...placed]);
    raised.set(id, place === null ? null : box.top - place.top);
    if (place !== null) {
      placed.push(place);
    }
  }
  return raised;
}

function freePlace(box: Box, others: readonly Box[]): Box | null {
  let place = box;
  // Each round leaves one of them below for good.
  for (let round = 0; round <= others.length; round += 1) {
    const current = place;
    const hit = others.find((other) => touches(current, other));
    if (hit === undefined) {
      return place;
    }
    place = { ...place, top: hit.top - box.height - GAP };
    if (place.top < 0 || box.top - place.top > MOST_ROWS * box.height) {
      return null;
    }
  }
  return null;
}

function touches(one: Box, other: Box): boolean {
  return (
    one.left < other.left + other.width &&
    other.left < one.left + one.width &&
    one.top < other.top + other.height &&
    other.top < one.top + one.height
  );
}
