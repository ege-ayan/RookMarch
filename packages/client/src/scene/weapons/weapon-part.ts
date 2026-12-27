import type { ModelBox } from "../solid/box-model.ts";

/** What moves by itself while a weapon is loaded. `hinged` are barrels that break open, or a lid. */
export const WeaponPart = { magazine: 0, bolt: 1, hinged: 2 } as const;
export type WeaponPart = (typeof WeaponPart)[keyof typeof WeaponPart];

/** A piece of a weapon. Without a part it belongs to the rest, which never moves. */
export type WeaponBox = ModelBox & { part?: WeaponPart };

export function asPart(part: WeaponPart, boxes: readonly ModelBox[]): WeaponBox[] {
  return boxes.map((box) => ({ ...box, part }));
}
