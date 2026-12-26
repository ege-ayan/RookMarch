import type { HitNews } from "@rookmarch/shared/protocol/server-message";
import type { Team } from "@rookmarch/shared/team";
import { useReducer } from "preact/hooks";

export const HudNewsKind = { hit: "hit", hurt: "hurt", kill: "kill", left: "left" } as const;
export type HudNewsKind = (typeof HudNewsKind)[keyof typeof HudNewsKind];

export type KillParty = { name: string; team: Team; isSelf: boolean };
export type Kill = { killer: KillParty; victim: KillParty; isHeadshot: boolean };

/** Something that is shown for a moment. */
export type HudNews =
  | ({ kind: typeof HudNewsKind.hit } & HitNews)
  /** `angle` is where the shot came from, in radians to the right of where the player looks. */
  | { kind: typeof HudNewsKind.hurt; angle: number }
  | ({ kind: typeof HudNewsKind.kill } & Kill)
  /** The player has left the match, so its news are old. */
  | { kind: typeof HudNewsKind.left };

/** The number tells one piece of news from the next one like it. */
type Numbered<News> = News & { number: number };

export type RecentNews = {
  hit: Numbered<HitNews> | null;
  hurt: Numbered<{ angle: number }> | null;
  /** The newest last. */
  kills: readonly Numbered<Kill>[];
  count: number;
};

const NOTHING: RecentNews = { hit: null, hurt: null, kills: [], count: 0 };
const SHOWN_KILLS = 5;

export function useHudNews(): [RecentNews, (news: HudNews) => void] {
  return useReducer(withNews, NOTHING);
}

function withNews(recent: RecentNews, news: HudNews): RecentNews {
  const number = recent.count + 1;
  switch (news.kind) {
    case HudNewsKind.hit:
      return { ...recent, count: number, hit: { ...news, number } };
    case HudNewsKind.hurt:
      return { ...recent, count: number, hurt: { ...news, number } };
    case HudNewsKind.kill:
      return { ...recent, count: number, kills: [...recent.kills, { ...news, number }].slice(-SHOWN_KILLS) };
    case HudNewsKind.left:
      return NOTHING;
  }
}
