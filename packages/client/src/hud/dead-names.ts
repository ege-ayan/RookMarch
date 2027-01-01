import { type Heavy, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";

/** What the largest of the dead are called, and what to do about them. */
export const HEAVY_NAMES: Readonly<Record<Heavy, { name: string; hint: string }>> = {
  [ZombieKind.butcher]: { name: "The Butcher", hint: "Keep moving, and aim for the glow in his belly" },
  [ZombieKind.stoker]: { name: "The Stoker", hint: "Keep out of his breath, and shoot the furnace on his back" },
  [ZombieKind.concierge]: { name: "The Concierge", hint: "When the bell rings, turn round. The keys are on his back" },
  [ZombieKind.soprano]: { name: "The Soprano", hint: "She is blind. Be quiet, and wait for her high note" },
  [ZombieKind.foreman]: { name: "The Foreman", hint: "Nobody stays dead near him. Break the clock on his chest" },
  [ZombieKind.marshal]: { name: "The Field Marshal", hint: "Watch which card he plays" },
  [ZombieKind.ox]: { name: "The Ox", hint: "Step aside when it charges, and shoot the fuel on its back" },
};
