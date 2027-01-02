import { PRESETS, STORES, Trade } from "@rookmarch/shared/combat/loadouts";
import { TEAMS, Team } from "@rookmarch/shared/team";
import { describe, expect, it } from "vitest";

import { chosenLoadouts, exchanged, FIRST_SLOTS, PARTS, Part, slotName, withChosen } from "#/loadouts/slots.ts";
import { weaponChoices } from "#/loadouts/weapon-choices.ts";

const kept = { slots: FIRST_SLOTS, chosenSlot: 1 };

describe("the slots of a player", () => {
  it("hold the loadout that they have chosen, or that of a rifleman", () => {
    expect(chosenLoadouts(kept)).toBe(PRESETS[Trade.assault]);
    expect(chosenLoadouts({ ...kept, chosenSlot: 99 })).toBe(PRESETS[Trade.rifleman]);
  });

  it("change only where the player is", () => {
    const { slots } = withChosen(kept, { name: "Mine" });
    expect(slots[1]).toEqual({ ...FIRST_SLOTS[1], name: "Mine" });
    expect(slots.toSpliced(1, 1)).toEqual(FIRST_SLOTS.toSpliced(1, 1));
  });

  it("have a name even if nobody has given them one", () => {
    expect(FIRST_SLOTS.slice(0, 1).map((slot) => slotName({ ...slot, name: "  " }, 0))).toEqual(["Loadout 1"]);
  });
});

describe("the parts of a loadout", () => {
  const loadout = PRESETS[Trade.rifleman][Team.allies];

  it("can be exchanged for everything that there is to choose from", () => {
    for (const team of TEAMS) {
      for (const part of PARTS) {
        const names = weaponChoices(team, part).flatMap(({ choices }) => choices.map(({ value }) => value));
        expect(names).toHaveLength(STORES[team][part].length);
        const got = names.map((name) => exchanged(team, PRESETS[Trade.rifleman][team], part, name)[part]);
        expect(new Set(got)).toEqual(new Set(STORES[team][part]));
      }
    }
  });

  it("stay as they are for what the country does not have", () => {
    for (const part of PARTS) {
      expect(exchanged(Team.allies, loadout, part, "Excalibur")).toEqual(loadout);
    }
  });

  it("are shown with a picture and a few words", () => {
    const all = PARTS.flatMap((part) => weaponChoices(Team.axis, part)).flatMap(({ choices }) => choices);
    expect(all.map(({ pictures = [] }) => pictures.filter(Boolean).length)).toEqual(all.map(() => 1));
    const kit = weaponChoices(Team.allies, Part.utility).flatMap(({ choices }) => choices);
    expect(kit.some(({ note }) => note?.endsWith("repairs") === true)).toBe(true);
  });
});
