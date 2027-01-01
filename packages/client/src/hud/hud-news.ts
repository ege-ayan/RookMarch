import type { Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Title } from "@rookmarch/shared/honours";
import type { Boon } from "@rookmarch/shared/night/boons";
import { type HitNews, HitPart, type KillMeans, type StrikeNews } from "@rookmarch/shared/protocol/server-message";
import type { StrongholdKind } from "@rookmarch/shared/strongholds";
import type { Team } from "@rookmarch/shared/team";
import type { VehicleModel } from "@rookmarch/shared/vehicles/vehicle-model";
import { useCallback, useEffect, useReducer } from "preact/hooks";

import { PRAISE_MS, type Praise } from "../honours/praises.ts";
import type { Herald } from "./night-words.ts";

export const HudNewsKind = {
  hit: "hit",
  hurt: "hurt",
  kill: "kill",
  wreck: "wreck",
  points: "points",
  omen: "omen",
  door: "door",
  boon: "boon",
  engine: "engine",
  zone: "zone",
  capture: "capture",
  goal: "goal",
  praise: "praise",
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
/** A team has taken a zone or a stronghold. */
export type TakenZone = { name: string; team: Team };

/** The player's side has taken something, or lost it to the enemy. `stronghold` is null for a zone. */
export type Capture = { name: string; stronghold: StrongholdKind | null; isOurs: boolean };

/** A goal for `team`, by nobody if `scorer` is null. */
export type Goal = { team: Team; scorer: KillParty | null; isOwnGoal: boolean; isOurs: boolean };

/** Somebody is known for something from now on. */
export type Renown = { party: KillParty; title: Title };

/** `isSore` is for a hit that hurt more than others. */
export type DealtDamage = { amount: number; isSore: boolean; isKill: boolean };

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
  | ({ kind: typeof HudNewsKind.capture } & Capture)
  | ({ kind: typeof HudNewsKind.goal } & Goal)
  | { kind: typeof HudNewsKind.praise; praise: Praise }
  | ({ kind: typeof HudNewsKind.title } & Renown)
  /** The player has hit a tank. */
  | ({ kind: typeof HudNewsKind.strike } & StrikeNews)
  /** The night has done something to everybody. */
  | { kind: typeof HudNewsKind.omen; herald: Herald }
  /** Points that the player has earned at night. */
  | { kind: typeof HudNewsKind.points; amount: number }
  /** The player has left the match, so its news are old. */
  | { kind: typeof HudNewsKind.left };

/** The number tells one piece of news from the next one like it. `until` is when it has been seen. */
type Fleeting<News> = News & { number: number; until: number };

type FeedKind =
  | typeof HudNewsKind.kill
  | typeof HudNewsKind.wreck
  | typeof HudNewsKind.door
  | typeof HudNewsKind.boon
  | typeof HudNewsKind.engine
  | typeof HudNewsKind.zone
  | typeof HudNewsKind.goal
  | typeof HudNewsKind.title;
export type FeedEntry = Extract<HudNews, { kind: FeedKind }>;
/** What the player themselves has brought down. */
export type Deed = Extract<HudNews, Kill | Wreck>;

export type RecentNews = {
  hit: Fleeting<HitNews> | null;
  hurt: Fleeting<{ angle: number }> | null;
  /** What each of the last hits has done to one of the dead, the newest last. */
  damage: readonly Fleeting<DealtDamage>[];
  omen: Fleeting<{ herald: Herald }> | null;
  points: Fleeting<{ amount: number }> | null;
  /** Deaths, vehicles that were destroyed, doors that were opened, zones that were taken and goals, the newest last. */
  feed: readonly Fleeting<FeedEntry>[];
  deed: Fleeting<Deed> | null;
  praise: Fleeting<{ praise: Praise }> | null;
  strike: Fleeting<StrikeNews> | null;
  capture: Fleeting<Capture> | null;
  goal: Fleeting<Goal> | null;
  /** How the player died last. */
  fate: Kill | null;
  count: number;
};

export const NO_NEWS: RecentNews = {
  hit: null,
  hurt: null,
  damage: [],
  omen: null,
  points: null,
  feed: [],
  deed: null,
  praise: null,
  strike: null,
  capture: null,
  goal: null,
  fate: null,
  count: 0,
};
const SHOWN_ENTRIES = 5;
const SHOWN_NUMBERS = 9;
/** For how long each is seen, in milliseconds. The styles let it fade within that time. */
const SEEN_MS = {
  hit: 700,
  hurt: 1200,
  damage: 800,
  omen: 4200,
  points: 1100,
  strike: 4350,
  capture: 5100,
  goal: 5100,
  entry: 8000,
  deed: 2400,
  praise: PRAISE_MS,
} as const;

/**
 * What has just happened. News that have been seen are gone for good. If the styles only hid them, all of them would
 * be back whenever the player returns from the menu or from another tab.
 */
export function useHudNews(): [RecentNews, (news: HudNews) => void] {
  const [recent, change] = useReducer((before: RecentNews, step: (before: RecentNews) => RecentNews) => {
    return step(before);
  }, NO_NEWS);
  const tell = useCallback((news: HudNews) => {
    const now = performance.now();
    change((before) => withNews(withoutOld(before, now), news, now));
  }, []);

  const nextEnd = Math.min(...fleeting(recent).map(({ until }) => until));
  useEffect(() => {
    if (!Number.isFinite(nextEnd)) {
      return;
    }
    const clear = (): void => {
      change((before) => withoutOld(before, performance.now()));
    };
    const timer = setTimeout(clear, nextEnd - performance.now());
    // Timers are late in a tab that nobody sees.
    document.addEventListener("visibilitychange", clear);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", clear);
    };
  }, [nextEnd]);
  return [recent, tell];
}

function fleeting({
  hit,
  hurt,
  damage,
  omen,
  points,
  strike,
  capture,
  goal,
  deed,
  praise,
  feed,
}: RecentNews): { until: number }[] {
  return [hit, hurt, omen, points, strike, capture, goal, deed, praise, ...damage, ...feed].filter(
    (news) => news !== null,
  );
}

export function withoutOld(recent: RecentNews, now: number): RecentNews {
  if (fleeting(recent).every(({ until }) => until > now)) {
    return recent;
  }
  const { hit, hurt, damage, omen, points, strike, capture, goal, deed, praise, feed } = recent;
  const ifNew = <News extends { until: number }>(news: News | null): News | null => {
    return news !== null && news.until > now ? news : null;
  };
  return {
    ...recent,
    hit: ifNew(hit),
    hurt: ifNew(hurt),
    damage: damage.filter(({ until }) => until > now),
    omen: ifNew(omen),
    points: ifNew(points),
    strike: ifNew(strike),
    capture: ifNew(capture),
    goal: ifNew(goal),
    deed: ifNew(deed),
    praise: ifNew(praise),
    feed: feed.filter(({ until }) => until > now),
  };
}

export function withNews(before: RecentNews, news: HudNews, now: number): RecentNews {
  const number = before.count + 1;
  const recent = { ...before, count: number };
  switch (news.kind) {
    case HudNewsKind.hit:
      return { ...withDamage(recent, news, now), hit: { ...news, number, until: now + SEEN_MS.hit } };
    case HudNewsKind.hurt:
      return { ...recent, hurt: { ...news, number, until: now + SEEN_MS.hurt } };
    case HudNewsKind.omen:
      return { ...recent, omen: { ...news, number, until: now + SEEN_MS.omen } };
    case HudNewsKind.points:
      return { ...recent, points: { ...news, number, until: now + SEEN_MS.points } };
    case HudNewsKind.strike:
      return { ...recent, strike: { ...news, number, until: now + SEEN_MS.strike } };
    case HudNewsKind.capture:
      return { ...recent, capture: { ...news, number, until: now + SEEN_MS.capture } };
    case HudNewsKind.goal:
      return { ...withEntry(recent, news, now), goal: { ...news, number, until: now + SEEN_MS.goal } };
    case HudNewsKind.praise:
      return { ...recent, praise: { ...news, number, until: now + SEEN_MS.praise } };
    case HudNewsKind.kill: {
      const next = { ...withEntry(recent, news, now), fate: news.victim.isSelf ? news : recent.fate };
      return news.killer.isSelf && !news.victim.isSelf ? withDeed(next, news, now) : next;
    }
    case HudNewsKind.wreck: {
      const next = withEntry(recent, news, now);
      return news.killer.isSelf ? withDeed(next, news, now) : next;
    }
    case HudNewsKind.title:
    case HudNewsKind.door:
    case HudNewsKind.boon:
    case HudNewsKind.engine:
    case HudNewsKind.zone:
      return withEntry(recent, news, now);
    case HudNewsKind.left:
      return NO_NEWS;
  }
}

function withDamage(recent: RecentNews, { damage: amount, part, isKill }: HitNews, now: number): RecentNews {
  // Soldiers and vehicles do not tell how much a hit has done to them.
  if (amount === undefined || amount === 0) {
    return recent;
  }
  const isSore = part === HitPart.head;
  const fresh = { amount, isSore, isKill, number: recent.count, until: now + SEEN_MS.damage };
  return { ...recent, damage: [...recent.damage, fresh].slice(-SHOWN_NUMBERS) };
}

function withEntry(recent: RecentNews, entry: FeedEntry, now: number): RecentNews {
  const fresh = { ...entry, number: recent.count, until: now + SEEN_MS.entry };
  return { ...recent, feed: [...recent.feed, fresh].slice(-SHOWN_ENTRIES) };
}

function withDeed(recent: RecentNews, deed: Deed, now: number): RecentNews {
  return { ...recent, deed: { ...deed, number: recent.count, until: now + SEEN_MS.deed } };
}
