import type { ModelBox } from "./box-model.ts";
import { Axis, type Loft } from "./loft.ts";

/** How much of its radius an octagon has cut off at each corner. */
const ROUND = 0.586;

type Place = readonly [x: number, y: number, z: number];
type Span = readonly [from: number, to: number];

export function box(from: Place, to: Place, color: string): ModelBox {
  return { from, to, color };
}

/** How wide something is to each side of `x`, from its front to its back, at one height. */
type Tier = { y: number; half: number; z: Span; x?: number; cut?: number };

/** Something put up tier by tier, such as a turret. */
export function tiers(list: readonly Tier[], color: string): Loft {
  return {
    along: Axis.y,
    sections: list.map(({ y, half, z: [front, back], x = 0, cut = 0 }) => {
      return { at: y, middle: [x, (front + back) / 2], half: [half, (back - front) / 2], cut };
    }),
    color,
  };
}

/** How wide something is to each side of `x`, and from where to where it is high, at one place along its length. */
type Rib = { z: number; half: number; y: Span; x?: number; cut?: number };

/** Something that goes from the front to the back, such as a fuselage. */
export function ribs(list: readonly Rib[], color: string, underside: string = color): Loft {
  return {
    along: Axis.z,
    sections: list.map(({ z, half, y: [bottom, top], x = 0, cut = 0 }) => {
      return { at: z, middle: [x, (bottom + top) / 2], half: [half, (top - bottom) / 2], cut };
    }),
    color,
    underside,
  };
}

/** The leading and the trailing edge of a wing, how high it lies and how thick it is, at one place of its span. */
type Chord = { x: number; z: Span; y: number; thick: number; cut?: number };

/** A wing from its root to its tip, or anything else that goes from the middle to the right. */
export function wing(list: readonly Chord[], color: string, underside: string = color): Loft {
  return {
    along: Axis.x,
    sections: list.map(({ x, z: [front, back], y, thick, cut = 0 }) => {
      return { at: x, middle: [y, (front + back) / 2], half: [thick / 2, (back - front) / 2], cut };
    }),
    color,
    underside,
  };
}

/** A disc that stands upright and rolls ahead, from `x` to `x + width`. */
export function wheel([x, y, z]: Place, radius: number, width: number, color: string): Loft {
  const round = { middle: [y, z], half: [radius, radius], cut: radius * ROUND } as const;
  return {
    along: Axis.x,
    sections: [
      { at: x, ...round },
      { at: x + width, ...round },
    ],
    color,
  };
}

/** A tube along the way ahead, whose radius may change on the way. */
export function tube(
  [x, y]: readonly [x: number, y: number],
  [from, to]: Span,
  radius: number | readonly [atFrom: number, atTo: number],
  color: string,
): Loft {
  const [atFrom, atTo] = typeof radius === "number" ? [radius, radius] : radius;
  return ribs(
    [
      { z: from, x, half: atFrom, y: [y - atFrom, y + atFrom], cut: atFrom * ROUND },
      { z: to, x, half: atTo, y: [y - atTo, y + atTo], cut: atTo * ROUND },
    ],
    color,
  );
}

/** An upright drum, such as a cupola. */
export function drum([x, y, z]: Place, radius: number, height: number, color: string): Loft {
  const round = { middle: [x, z], half: [radius, radius], cut: radius * ROUND } as const;
  return {
    along: Axis.y,
    sections: [
      { at: y, ...round },
      { at: y + height, ...round },
    ],
    color,
  };
}
