import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { PRESETS, Trade } from "@rookmarch/shared/combat/loadouts";
import { freshSoldier } from "@rookmarch/shared/combat/soldier";
import { Team } from "@rookmarch/shared/team";
import { Seat } from "@rookmarch/shared/vehicles/seats";
import { describe, expect, it } from "vitest";

import { keyName, USUAL_KEYS } from "#/controls/key-bindings.ts";
import type { HudPrompt } from "#/hud/hud-prompt.ts";
import { swapHint } from "#/hud/swap-hint.ts";
import { boardingHint } from "#/hud/vehicle-names.ts";
import { anyTip } from "#/loading/tips.ts";

import { shownGun, shownPlane, shownTank } from "../fixtures/shown.ts";

const read = (hint: HudPrompt | null): string | null =>
  hint === null ? null : `${hint.before} ${hint.name} ${hint.after}`.trim();

describe("what the key does", () => {
  const soldier = freshSoldier([0, 0, 0], PRESETS[Trade.rifleman][Team.allies]);
  const { arms } = soldier;
  const short = { ...soldier, arms: { ...arms, first: { ...arms.first, reserve: 0 } } };

  it("is to swap weapons, or to take the ammunition of the same one", () => {
    expect(swapHint(soldier, null)).toBeNull();
    expect(read(swapHint(soldier, Weapon.mp40))).toBe("Swap your M1 Garand for the MP 40");
    expect(read(swapHint(short, Weapon.garand))).toBe("Take the ammunition for your M1 Garand");
    expect(swapHint(soldier, Weapon.garand)).toBeNull();
  });

  it("is to get into what stands there", () => {
    const poses = {
      tanks: [shownTank(1, [0, 0, 0])],
      planes: [shownPlane(2, [0, 0, 0])],
      guns: [shownGun(3, [0, 0, 0])],
    };
    expect(read(boardingHint({ seat: Seat.driver, tankId: 1 }, poses))).toBe("Get into the Sherman to drive");
    expect(read(boardingHint({ seat: Seat.gunner, tankId: 1 }, poses))).toMatch(/to man the machine gun$/);
    expect(read(boardingHint({ seat: Seat.pilot, planeId: 2 }, poses))).toBe("Take off in the Mustang");
    expect(read(boardingHint({ seat: Seat.gun, gunId: 3 }, poses))).toBe("Man the MG 42");
  });

  it("is not told before the vehicle is known", () => {
    const none = { tanks: [], planes: [], guns: [] };
    expect(boardingHint({ seat: Seat.driver, tankId: 1 }, none)).toBeNull();
    expect(boardingHint({ seat: Seat.pilot, planeId: 1 }, none)).toBeNull();
    expect(boardingHint({ seat: Seat.gun, gunId: 1 }, none)).toBeNull();
  });
});

describe("a tip", () => {
  it("names the keys as the player has set them", () => {
    const tips = Array.from({ length: 300 }, () => anyTip()((action) => `[${keyName(USUAL_KEYS[action])}]`));
    expect(new Set(tips).size).toBeGreaterThan(5);
    expect(tips.every((tip) => tip.length > 20 && !tip.includes("undefined"))).toBe(true);
    expect(tips.some((tip) => tip.includes("["))).toBe(true);
  });
});
