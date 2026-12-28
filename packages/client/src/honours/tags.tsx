import type { JSX } from "preact";

import { HudNewsKind, type Kill, type RecentNews, type Wreck } from "../hud/hud-news.ts";
import { Manner } from "../hud/kill-feed.tsx";
import { TEAM_CLASSES } from "../hud/team-names.ts";
import { vehicleName } from "../hud/vehicle-names.ts";
import { Icon } from "../icons/icon.tsx";
import { EXPLOSION } from "../icons/pixel-icons.ts";
import { MEDAL_LOOKS, TIER_CLASSES } from "./medal-looks.ts";
import { TITLE_LOOKS } from "./title-looks.ts";

/** What the player has just done, at the top of the picture, the newest last. */
export function Tags({ deeds }: Pick<RecentNews, "deeds">): JSX.Element {
  return (
    <ol class="tags" aria-live="polite">
      {deeds.map((deed) => (
        <Tag key={deed.number} deed={deed} />
      ))}
    </ol>
  );
}

function Tag({ deed }: { deed: RecentNews["deeds"][number] }): JSX.Element {
  switch (deed.kind) {
    case HudNewsKind.kill:
      return <KillTag kill={deed} />;
    case HudNewsKind.wreck:
      return <WreckTag wreck={deed} />;
    case HudNewsKind.medal: {
      const { name, blurb, icon, tier } = MEDAL_LOOKS[deed.medal];
      return (
        <li class={`medal ${TIER_CLASSES[tier]}`} style={{ "--turn": deed.turn }}>
          <Icon outline={icon} name="" />
          <strong>{name}</strong>
          <small>{blurb}</small>
        </li>
      );
    }
    case HudNewsKind.title: {
      const { name, icon, deed: reason } = TITLE_LOOKS[deed.title];
      return (
        <li class="medal title" style={{ "--turn": 0 }}>
          <Icon outline={icon} name="" />
          <strong>You are the {name}</strong>
          <small>{reason}</small>
        </li>
      );
    }
  }
}

function KillTag({ kill }: { kill: Kill }): JSX.Element {
  const { name, team } = kill.victim;
  return (
    <li class="slain">
      Killed <strong class={team === null ? "undead" : TEAM_CLASSES[team]}>{name}</strong> <Manner kill={kill} />
    </li>
  );
}

function WreckTag({ wreck: { vehicle } }: { wreck: Wreck }): JSX.Element {
  return (
    <li class="slain">
      Destroyed <strong class={TEAM_CLASSES[vehicle.make]}>{vehicleName(vehicle)}</strong>{" "}
      <Icon outline={EXPLOSION} name="" />
    </li>
  );
}
