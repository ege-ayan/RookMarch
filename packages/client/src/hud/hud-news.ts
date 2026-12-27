import type { HitNews, KillMeans } from "@rookmarch/shared/protocol/server-message";
import type { Team } from "@rookmarch/shared/team";
import type { VehicleModel } from "@rookmarch/shared/vehicles/vehicle-model";
import { useReducer } from "preact/hooks";

export const HudNewsKind = {
  hit: "hit",
  hurt: "hurt",
  kill: "kill",
  wreck: "wreck",
  prize: "prize",
  points: "points",
  door: "door",
  left: "left",
} as const;
export type HudNewsKind = (typeof HudNewsKind)[keyof typeof HudNewsKind];

/** The dead of a night are in no team. */
export type KillParty = { name: string; team: Team | null; isSelf: boolean };
export type Kill = { killer: KillParty; victim: KillParty; means: KillMeans };
export type Wreck = { killer: KillParty; vehicle: VehicleModel };
export type Prize = { vehicle: VehicleModel };
export type OpenDoor = { name: string };

/** Something that is shown for a moment. */
export type HudNews =
  | ({ kind: typeof HudNewsKind.hit } & HitNews)
  /** `angle` is where the shot came from, in radians to the right of where the player looks. */
  | { kind: typeof HudNewsKind.hurt; angle: number }
  | ({ kind: typeof HudNewsKind.kill } & Kill)
  | ({ kind: typeof HudNewsKind.wreck } & Wreck)
  /** A vehicle that comes only once in a match is ready for whoever gets there first. */
  | ({ kind: typeof HudNewsKind.prize } & Prize)
  /** People have opened a door at night. */
  | ({ kind: typeof HudNewsKind.door } & OpenDoor)
  /** Points that the player has earned at night. */
  | { kind: typeof HudNewsKind.points; amount: number }
  /** The player has left the match, so its news are old. */
  | { kind: typeof HudNewsKind.left };

/** The number tells one piece of news from the next one like it. */
type Numbered<News> = News & { number: number };

export type FeedEntry = Extract<HudNews, Kill | Wreck | Prize | OpenDoor>;

export type RecentNews = {
  hit: Numbered<HitNews> | null;
  hurt: Numbered<{ angle: number }> | null;
  points: Numbered<{ amount: number }> | null;
  /** Deaths, vehicles that were destroyed or are ready, and doors that were opened, the newest last. */
  feed: readonly Numbered<FeedEntry>[];
  count: number;
};

const NOTHING: RecentNews = { hit: null, hurt: null, points: null, feed: [], count: 0 };
const SHOWN_ENTRIES = 5;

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
    case HudNewsKind.points:
      return { ...recent, count: number, points: { ...news, number } };
    case HudNewsKind.kill:
    case HudNewsKind.wreck:
    case HudNewsKind.prize:
    case HudNewsKind.door:
      return { ...recent, count: number, feed: [...recent.feed, { ...news, number }].slice(-SHOWN_ENTRIES) };
    case HudNewsKind.left:
      return NOTHING;
  }
}
