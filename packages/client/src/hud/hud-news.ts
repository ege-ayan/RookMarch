import type { Weapon } from "@rookmarch/shared/combat/arsenal";
import type { HitNews, KillMeans } from "@rookmarch/shared/protocol/server-message";
import type { Team } from "@rookmarch/shared/team";
import type { VehicleModel } from "@rookmarch/shared/vehicles/vehicle-model";
import { useReducer } from "preact/hooks";

export const HudNewsKind = {
  hit: "hit",
  hurt: "hurt",
  kill: "kill",
  wreck: "wreck",
  points: "points",
  door: "door",
  zone: "zone",
  left: "left",
} as const;
export type HudNewsKind = (typeof HudNewsKind)[keyof typeof HudNewsKind];

/** The dead of a night are in no team. */
export type KillParty = { name: string; team: Team | null; isSelf: boolean };
export type Kill = {
  killer: KillParty;
  victim: KillParty;
  means: KillMeans;
  /** Null when it was none. */
  weapon: Weapon | null;
  /** What the killer sits in, null on foot. */
  ridden: VehicleModel | null;
};
export type Wreck = { killer: KillParty; vehicle: VehicleModel; weapon: Weapon | null };
export type OpenDoor = { name: string };
/** A team has taken a zone. */
export type TakenZone = { letter: string; team: Team };

/** Something that is shown for a moment. */
export type HudNews =
  | ({ kind: typeof HudNewsKind.hit } & HitNews)
  /** `angle` is where the shot came from, in radians to the right of where the player looks. */
  | { kind: typeof HudNewsKind.hurt; angle: number }
  | ({ kind: typeof HudNewsKind.kill } & Kill)
  | ({ kind: typeof HudNewsKind.wreck } & Wreck)
  /** People have opened a door at night. */
  | ({ kind: typeof HudNewsKind.door } & OpenDoor)
  | ({ kind: typeof HudNewsKind.zone } & TakenZone)
  /** Points that the player has earned at night. */
  | { kind: typeof HudNewsKind.points; amount: number }
  /** The player has left the match, so its news are old. */
  | { kind: typeof HudNewsKind.left };

/** The number tells one piece of news from the next one like it. */
type Numbered<News> = News & { number: number };

export type FeedEntry = Extract<HudNews, Kill | Wreck | OpenDoor | TakenZone>;

export type RecentNews = {
  hit: Numbered<HitNews> | null;
  hurt: Numbered<{ angle: number }> | null;
  points: Numbered<{ amount: number }> | null;
  /** Deaths, vehicles that were destroyed, doors that were opened and zones that were taken, the newest last. */
  feed: readonly Numbered<FeedEntry>[];
  /** How the player died last. */
  fate: Kill | null;
  count: number;
};

const NOTHING: RecentNews = { hit: null, hurt: null, points: null, feed: [], fate: null, count: 0 };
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
      return { ...withEntry(recent, news), fate: news.victim.isSelf ? news : recent.fate };
    case HudNewsKind.wreck:
    case HudNewsKind.door:
    case HudNewsKind.zone:
      return withEntry(recent, news);
    case HudNewsKind.left:
      return NOTHING;
  }
}

function withEntry(recent: RecentNews, entry: FeedEntry): RecentNews {
  const number = recent.count + 1;
  return { ...recent, count: number, feed: [...recent.feed, { ...entry, number }].slice(-SHOWN_ENTRIES) };
}
