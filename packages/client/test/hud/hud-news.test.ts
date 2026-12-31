import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { Medal } from "@rookmarch/shared/honours";
import { HitPart, KillMeans } from "@rookmarch/shared/protocol/server-message";
import { StrongholdKind } from "@rookmarch/shared/strongholds";
import { Team } from "@rookmarch/shared/team";
import { describe, expect, it } from "vitest";

import { type HudNews, HudNewsKind, NO_NEWS, withNews, withoutOld } from "#/hud/hud-news.ts";

const KILL: HudNews = {
  kind: HudNewsKind.kill,
  killer: { name: "Ann", team: Team.allies, isSelf: true },
  victim: { name: "Bob", team: Team.axis, isSelf: false },
  means: KillMeans.shot,
  weapon: Weapon.garand,
  ridden: null,
};

describe("the news on the screen", () => {
  it("are gone for good once they have been seen", () => {
    const praised = withNews(NO_NEWS, { kind: HudNewsKind.praise, praise: { medal: Medal.headshot } }, 0);
    const recent = withNews(praised, KILL, 10);
    expect(withoutOld(recent, 20)).toBe(recent);
    expect(withoutOld(recent, 3000)).toMatchObject({ praise: null, deed: null, feed: [{ kind: HudNewsKind.kill }] });
    expect(withoutOld(recent, 60_000)).toEqual({ ...NO_NEWS, count: 2 });
  });

  it("show only the last deed and the last praise", () => {
    const twice = withNews(withNews(NO_NEWS, KILL, 0), KILL, 100);
    expect(twice.deed?.number).toBe(2);
    expect(twice.feed).toHaveLength(2);
  });

  it("show what was captured for a while", () => {
    const capture = { name: "Hospital", stronghold: StrongholdKind.hospital, isOurs: true };
    const recent = withNews(NO_NEWS, { kind: HudNewsKind.capture, ...capture }, 0);
    expect(withoutOld(recent, 4000).capture).toMatchObject(capture);
    expect(withoutOld(recent, 6000).capture).toBeNull();
  });

  it("tell how much a hit did only if there is something to tell", () => {
    const hit = { kind: HudNewsKind.hit, part: HitPart.body, isKill: false } as const;
    expect(withNews(NO_NEWS, { ...hit, damage: 0 }, 0)).toMatchObject({ hit: { part: HitPart.body }, damage: [] });
    expect(withNews(NO_NEWS, { ...hit, damage: 40 }, 0).damage).toMatchObject([{ amount: 40 }]);
  });

  it("remember how the player died, however long ago", () => {
    const { killer, victim } = KILL;
    const recent = withNews(NO_NEWS, { ...KILL, killer: victim, victim: killer }, 0);
    expect(withoutOld(recent, 60_000).fate?.killer.name).toBe("Bob");
  });
});
