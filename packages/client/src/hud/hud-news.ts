import type { Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Medal, Title } from "@rookmarch/shared/honours";
import type { Boon } from "@rookmarch/shared/night/boons";
import type { HitNews, KillMeans, StrikeNews } from "@rookmarch/shared/protocol/server-message";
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
  boon: "boon",
  engine: "engine",
  zone: "zone",
  medal: "medal",
  title: "title",
  strike: "strike",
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
/** The dead have left something for everybody. */
export type FoundBoon = { boon: Boon };
/** People have started an engine. */
export type StartedEngine = { name: string };
/** A team has taken a zone. */
export type TakenZone = { letter: string; team: Team };

/** The player is praised. `turn` is the place of a medal among those for the same deed. */
export type Praise = { medal: Medal; turn: number };
/** Somebody is known for something from now on. */
export type Renown = { party: KillParty; title: Title };

/** Something that is shown for a moment. */
export type HudNews =
  | ({ kind: typeof HudNewsKind.hit } & HitNews)
  /** `angle` is where the shot came from, in radians to the right of where the player looks. */
  | { kind: typeof HudNewsKind.hurt; angle: number }
  | ({ kind: typeof HudNewsKind.kill } & Kill)
  | ({ kind: typeof HudNewsKind.wreck } & Wreck)
  /** People have opened a door at night. */
  | ({ kind: typeof HudNewsKind.door } & OpenDoor)
  | ({ kind: typeof HudNewsKind.boon } & FoundBoon)
  | ({ kind: typeof HudNewsKind.engine } & StartedEngine)
  | ({ kind: typeof HudNewsKind.zone } & TakenZone)
  | ({ kind: typeof HudNewsKind.medal } & Praise)
  | ({ kind: typeof HudNewsKind.title } & Renown)
  /** The player has hit a tank. */
  | ({ kind: typeof HudNewsKind.strike } & StrikeNews)
  /** Points that the player has earned at night. */
  | { kind: typeof HudNewsKind.points; amount: number }
  /** The player has left the match, so its news are old. */
  | { kind: typeof HudNewsKind.left };

/** The number tells one piece of news from the next one like it. */
type Numbered<News> = News & { number: number };

export type FeedEntry = Extract<HudNews, Kill | Wreck | OpenDoor | FoundBoon | StartedEngine | TakenZone | Renown>;
/** What the player themselves has done. */
export type Deed = Extract<HudNews, Kill | Wreck | Praise | Renown>;

export type RecentNews = {
  hit: Numbered<HitNews> | null;
  hurt: Numbered<{ angle: number }> | null;
  points: Numbered<{ amount: number }> | null;
  /** Deaths, vehicles that were destroyed, doors that were opened and zones that were taken, the newest last. */
  feed: readonly Numbered<FeedEntry>[];
  /** The newest last. */
  deeds: readonly Numbered<Deed>[];
  strike: Numbered<StrikeNews> | null;
  /** How the player died last. */
  fate: Kill | null;
  count: number;
};

const NOTHING: RecentNews = {
  hit: null,
  hurt: null,
  points: null,
  feed: [],
  deeds: [],
  strike: null,
  fate: null,
  count: 0,
};
const SHOWN_ENTRIES = 5;
/** Those that have been seen take no room, so there may be more of them. */
const SHOWN_DEEDS = 8;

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
    case HudNewsKind.strike:
      return { ...recent, count: number, strike: { ...news, number } };
    case HudNewsKind.kill: {
      const next = { ...withEntry(recent, news), fate: news.victim.isSelf ? news : recent.fate };
      return news.killer.isSelf && !news.victim.isSelf ? withDeed(next, news) : next;
    }
    case HudNewsKind.wreck:
      return news.killer.isSelf ? withDeed(withEntry(recent, news), news) : withEntry(recent, news);
    case HudNewsKind.title:
      return news.party.isSelf ? withDeed(withEntry(recent, news), news) : withEntry(recent, news);
    case HudNewsKind.medal:
      return withDeed(recent, news);
    case HudNewsKind.door:
    case HudNewsKind.boon:
    case HudNewsKind.engine:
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

function withDeed(recent: RecentNews, deed: Deed): RecentNews {
  const number = recent.count + 1;
  return { ...recent, count: number, deeds: [...recent.deeds, { ...deed, number }].slice(-SHOWN_DEEDS) };
}
