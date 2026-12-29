import { MEDALS, Medal, TITLES, Title } from "@rookmarch/shared/honours";
import { describe, expect, it } from "vitest";

import { MEDAL_LOOKS } from "#/honours/medal-looks.ts";
import { PRAISE_MS, Praises } from "#/honours/praises.ts";
import { TITLE_LOOKS } from "#/honours/title-looks.ts";

describe("the looks of medals and titles", () => {
  it("have a name of their own", () => {
    expect(new Set(MEDALS.map((medal) => MEDAL_LOOKS[medal].name)).size).toBe(MEDALS.length);
    expect(new Set(TITLES.map((title) => TITLE_LOOKS[title].name)).size).toBe(TITLES.length);
  });
});

describe("praise", () => {
  it("is given once for a deed, for the rarest thing about it", () => {
    const praises = new Praises();
    praises.add([{ medal: Medal.headshot }, { medal: Medal.pentaKill }, { medal: Medal.longShot }], 0);
    expect(praises.next(0)).toEqual({ medal: Medal.pentaKill });
    expect(praises.next(PRAISE_MS)).toBeNull();
  });

  it("comes one at a time when deeds follow each other", () => {
    const praises = new Praises();
    praises.add([{ medal: Medal.headshot }], 0);
    expect(praises.next(0)).toEqual({ medal: Medal.headshot });
    praises.add([{ medal: Medal.doubleKill }], 100);
    praises.add([{ title: Title.tankHunter }], 200);
    expect(praises.next(300)).toBeNull();
    expect(praises.next(PRAISE_MS)).toEqual({ title: Title.tankHunter });
    expect(praises.next(PRAISE_MS * 2)).toEqual({ medal: Medal.doubleKill });
  });

  it("is not given for what happened while nobody was looking", () => {
    const praises = new Praises();
    praises.add([{ medal: Medal.legend }], 0);
    praises.add([{ medal: Medal.pentaKill }], 1000);
    expect(praises.next(60_000)).toBeNull();
  });
});
