import { describe, expect, it } from "vitest";

import { armourDamageOf, shareAfter } from "#/combat/firearm.ts";
import { BodyPart, firstBodyPart, firstStruckPart, type Target } from "#/combat/hit-boxes.ts";
import type { Position } from "#/movement/collision.ts";
import { ZombieKind } from "#/night/zombie-kinds.ts";
import { extrasOf } from "#/night/zombie-traits.ts";

const standing: Target = { feet: [0, 0, 0], yaw: 0, isCrouched: false };

/** What is hit from in front, at a height and so far to the right. */
function hitAt(target: Target, height: number, aside = 0): BodyPart | undefined {
  return firstBodyPart(target, [aside, height, -5], [aside, height, 5])?.part;
}

describe("a body", () => {
  it("is hit where the bullet goes", () => {
    expect(hitAt(standing, 1.65)).toBe(BodyPart.head);
    expect(hitAt(standing, 1.25)).toBe(BodyPart.chest);
    expect(hitAt(standing, 2.2)).toBeUndefined();
  });

  it("is lower for whoever crouches or lies", () => {
    for (const posture of [{ isCrouched: true }, { isProne: true }]) {
      expect(hitAt({ ...standing, ...posture }, 1.65)).toBeUndefined();
    }
  });

  it("leans out with the head, which then is no longer over the feet", () => {
    const leaning = { ...standing, lean: 0.6 };
    expect(hitAt(leaning, 1.65, 0.6)).toBe(BodyPart.head);
    expect(hitAt(leaning, 1.65)).not.toBe(BodyPart.head);
  });

  it("is hit higher up if it is larger, and where it is sore", () => {
    const ox = { ...standing, size: 1.4, extras: extrasOf(ZombieKind.ox) };
    expect(hitAt(ox, 2.2)).toBe(BodyPart.head);
    expect(hitAt({ ...ox, yaw: Math.PI }, 1.6)).toBe(BodyPart.sore);
    expect(hitAt(ox, 1.6)).not.toBe(BodyPart.sore);
    expect(extrasOf(ZombieKind.walker)).toEqual([]);
  });
});

describe("a blow", () => {
  const swung = (x: number): readonly [Position, Position] => [
    [x, 1.65, -2],
    [x, 1.65, 1],
  ];

  it("lands where it is aimed", () => {
    expect(firstStruckPart(standing, ...swung(0))?.part).toBe(BodyPart.head);
  });

  it("counts for the chest when it only brushes past", () => {
    expect(firstBodyPart(standing, ...swung(0.35))).toBeNull();
    expect(firstStruckPart(standing, ...swung(0.35))?.part).toBe(BodyPart.chest);
    expect(firstStruckPart(standing, ...swung(1.5))).toBeNull();
  });
});

describe("a bullet", () => {
  it("does nothing to armour without any force of its own", () => {
    expect(armourDamageOf({ blast: null, force: null })).toEqual({ front: 0, side: 0, rear: 0 });
  });

  it("does less with everybody whom it has gone through", () => {
    expect(shareAfter(0)).toBe(1);
    expect(shareAfter(1)).toBeLessThan(1);
    expect(shareAfter(2)).toBeLessThan(shareAfter(1));
  });
});
