/** A rectangle of pixels. `right` and `top` are the first ones outside of it. */
export type Patch = { left: number; bottom: number; right: number; top: number };

/** The square of pixels with a place in its middle. */
export function squareAround(x: number, y: number, size: number): Patch {
  const [left, bottom] = [Math.round(x) - size / 2, Math.round(y) - size / 2];
  return { left, bottom, right: left + size, top: bottom + size };
}

/** What both have in common. Null when they do not touch. */
export function overlapOf(one: Patch, other: Patch): Patch | null {
  const overlap = {
    left: Math.max(one.left, other.left),
    bottom: Math.max(one.bottom, other.bottom),
    right: Math.min(one.right, other.right),
    top: Math.min(one.top, other.top),
  };
  return overlap.left < overlap.right && overlap.bottom < overlap.top ? overlap : null;
}

/** What a square takes in that it did not when it lay elsewhere: a strip on up to two of its sides. */
export function enteredBy(square: Patch, before: Patch | null): readonly Patch[] {
  const kept = before === null ? null : overlapOf(square, before);
  if (kept === null) {
    return [square];
  }
  return [
    { ...square, right: kept.left },
    { ...square, left: kept.right },
    { ...kept, bottom: square.bottom, top: kept.bottom },
    { ...kept, bottom: kept.top, top: square.top },
  ].filter((strip) => areaOf(strip) > 0);
}

/** Makes one of those that cost less to draw together than apart. */
export function joined(patches: Iterable<Patch>): readonly Patch[] {
  const apart: Patch[] = [];
  for (const patch of patches) {
    let whole = patch;
    let index = partnerOf(whole, apart);
    while (index >= 0) {
      const [partner = whole] = apart.splice(index, 1);
      whole = hullOf(whole, partner);
      index = partnerOf(whole, apart);
    }
    apart.push(whole);
  }
  return apart;
}

/** Cuts a rectangle along the edges of a picture of this size that is laid over the plane again and again. */
export function cutIntoPages({ left, bottom, right, top }: Patch, size: number): readonly Patch[] {
  return spansOf(left, right, size).flatMap(([from, to]) =>
    spansOf(bottom, top, size).map(([low, high]) => ({ left: from, right: to, bottom: low, top: high })),
  );
}

function spansOf(from: number, to: number, size: number): readonly (readonly [from: number, to: number])[] {
  const spans: [number, number][] = [];
  let start = from;
  while (start < to) {
    const end = Math.min(to, (Math.floor(start / size) + 1) * size);
    spans.push([start, end]);
    start = end;
  }
  return spans;
}

function partnerOf(patch: Patch, others: readonly Patch[]): number {
  return others.findIndex((other) => areaOf(hullOf(patch, other)) <= areaOf(patch) + areaOf(other));
}

function hullOf(one: Patch, other: Patch): Patch {
  return {
    left: Math.min(one.left, other.left),
    bottom: Math.min(one.bottom, other.bottom),
    right: Math.max(one.right, other.right),
    top: Math.max(one.top, other.top),
  };
}

function areaOf({ left, bottom, right, top }: Patch): number {
  return Math.max(0, right - left) * Math.max(0, top - bottom);
}
