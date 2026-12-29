import type { JSX } from "preact";

import { type Deed, HudNewsKind, type Kill, type RecentNews, type Wreck } from "../hud/hud-news.ts";
import { Manner } from "../hud/kill-feed.tsx";
import { TEAM_CLASSES } from "../hud/team-names.ts";
import { vehicleName } from "../hud/vehicle-names.ts";
import { Icon } from "../icons/icon.tsx";
import type { Outline } from "../icons/outline.ts";
import { EXPLOSION } from "../icons/pixel-icons.ts";
import { MEDAL_LOOKS, TIER_CLASSES } from "./medal-looks.ts";
import { type Praise, weightOf } from "./praises.ts";
import { TITLE_LOOKS } from "./title-looks.ts";

/** What the player has just done, and one praise for it, at the top of the picture. */
export function Tags({ deed, praise }: Pick<RecentNews, "deed" | "praise">): JSX.Element {
  return (
    <div class="tags" aria-live="polite">
      {deed !== null && <DeedTag key={`deed ${deed.number}`} deed={deed} />}
      {praise !== null && <PraiseTag key={`praise ${praise.number}`} {...praise} />}
    </div>
  );
}

function DeedTag({ deed }: { deed: Deed }): JSX.Element {
  return deed.kind === HudNewsKind.kill ? <KillTag kill={deed} /> : <WreckTag wreck={deed} />;
}

function PraiseTag({ praise }: { praise: Praise }): JSX.Element {
  const { name, reason, icon } = wordsFor(praise);
  const look = "medal" in praise ? TIER_CLASSES[weightOf(praise).tier] : "title";
  return (
    <p class={`medal ${look}`}>
      <Icon outline={icon} name="" />
      <strong>{name}</strong>
      <small>{reason}</small>
    </p>
  );
}

function wordsFor(praise: Praise): { name: string; reason: string; icon: Outline } {
  if ("medal" in praise) {
    const { name, blurb, icon } = MEDAL_LOOKS[praise.medal];
    return { name, icon, reason: blurb };
  }
  const { name, icon, deed } = TITLE_LOOKS[praise.title];
  return { name: `You are the ${name}`, icon, reason: deed };
}

function KillTag({ kill }: { kill: Kill }): JSX.Element {
  const { name, team } = kill.victim;
  return (
    <p class="slain">
      Killed <strong class={team === null ? "undead" : TEAM_CLASSES[team]}>{name}</strong> <Manner kill={kill} />
    </p>
  );
}

function WreckTag({ wreck: { vehicle } }: { wreck: Wreck }): JSX.Element {
  return (
    <p class="slain">
      Destroyed <strong class={TEAM_CLASSES[vehicle.make]}>{vehicleName(vehicle)}</strong>{" "}
      <Icon outline={EXPLOSION} name="" />
    </p>
  );
}
