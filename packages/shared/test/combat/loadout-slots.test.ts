import { describe, expect, it } from "vitest";

import { Weapon } from "#/combat/arsenal.ts";
import { type LoadoutSlot, parseSlots, SLOT_COUNT } from "#/combat/loadout-slots.ts";
import { PRESETS, Trade } from "#/combat/loadouts.ts";
import { Team } from "#/team.ts";

const SLOTS: readonly LoadoutSlot[] = Array.from({ length: SLOT_COUNT }, (_, index) => ({
  name: `Slot ${index}`,
  loadouts: PRESETS[Trade.marksman],
}));

describe("the slots for loadouts", () => {
  it("are read as they were kept", () => {
    expect(parseSlots(JSON.stringify(SLOTS))).toEqual(SLOTS);
  });

  it("are refused when they are something else", () => {
    expect(parseSlots("")).toBeNull();
    expect(parseSlots("{}")).toBeNull();
    expect(parseSlots(JSON.stringify(SLOTS.slice(1)))).toBeNull();
  });

  it("lose only what a country does not hand out", () => {
    const [first, ...others] = SLOTS;
    const loadouts = { ...PRESETS[Trade.marksman] };
    const odd = {
      ...first,
      loadouts: { ...loadouts, [Team.axis]: { ...loadouts[Team.axis], primary: Weapon.garand } },
    };
    const read = parseSlots(JSON.stringify([odd, ...others]))?.[0]?.loadouts;
    expect(read?.[Team.axis]).toEqual({ ...loadouts[Team.axis], primary: Weapon.gewehr43 });
    expect(read?.[Team.allies]).toEqual(loadouts[Team.allies]);
  });
});
