import type { HandWeapon } from "@rookmarch/shared/combat/arsenal";

import type { Solid } from "../solid/box-model.ts";
import { box, tube } from "../solid/shapes.ts";
import type { Spot } from "./track.ts";
import { Carriage, carriageOf, tipOf, WEAPON_MODELS } from "./weapon-models.ts";

const PAINT = { body: "#4f5636", head: "#3c4229", clamp: "#26282a", glass: "#e9dfb4" } as const;

/** A torch in voxels of the weapons, from the middle of its glass. The clamp goes up to the barrel. */
export const TORCH_MODEL: readonly Solid[] = [
  tube([0, 0], [0, 0.4], 1.25, PAINT.glass),
  tube([0, 0], [0.3, 2.4], [1.55, 1.2], PAINT.head),
  tube([0, 0], [2.4, 7.6], 1.05, PAINT.body),
  box([-0.45, 0.8, 3.4], [0.45, 2, 4.6], PAINT.clamp),
];

/** From its glass to the middle of a fist around it. */
export const TORCH_GRIP = 4.8;

/** So far behind the muzzle the glass is, out of the way of the flash. */
const BEHIND_MUZZLE = 1.5;
/** So much of a barrel, from its muzzle on, has to be clear of the torch. */
const CLAMPED = 5;
/** From the underside of a barrel to the middle of the torch. A folded bipod does not push it down further than `most`. */
const BELOW = { barrel: 1.9, most: 4.5 } as const;

/** Where the glass of a torch is that is clamped under a barrel, from the grip. Null for blades, beside which it is in the fist. */
export function torchSpot(weapon: HandWeapon): Spot | null {
  if (carriageOf(weapon) === Carriage.blade) {
    return null;
  }
  const [x, y, z] = tipOf(weapon);
  const front = WEAPON_MODELS[weapon].filter(({ from }) => from[2] < z + CLAMPED);
  const underside = Math.min(y, ...front.map(({ from }) => from[1]));
  return [x, Math.max(underside, y - BELOW.most) - BELOW.barrel, z + BEHIND_MUZZLE];
}
