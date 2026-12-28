import { MEDALS, Medal, TITLES } from "@rookmarch/shared/honours";
import { describe, expect, it } from "vitest";

import { MEDAL_LOOKS, rarest } from "#/honours/medal-looks.ts";
import { TITLE_LOOKS } from "#/honours/title-looks.ts";

describe("the tags for a deed", () => {
  it("have a name of their own for every medal and title", () => {
    expect(new Set(MEDALS.map((medal) => MEDAL_LOOKS[medal].name)).size).toBe(MEDALS.length);
    expect(new Set(TITLES.map((title) => TITLE_LOOKS[title].name)).size).toBe(TITLES.length);
  });

  it("leave out the most common ones when there are too many, and keep their order", () => {
    const earned = [Medal.headshot, Medal.duckHunt, Medal.payback, Medal.longShot, Medal.pentaKill, Medal.eagleEye];
    expect(rarest(earned)).toEqual([Medal.duckHunt, Medal.longShot, Medal.pentaKill, Medal.eagleEye]);
    expect(rarest([Medal.headshot])).toEqual([Medal.headshot]);
  });
});
