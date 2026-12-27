import { KillMeans } from "@rookmarch/shared/protocol/server-message";
import type { JSX } from "preact";

import type { Kill } from "./hud-news.ts";
import type { HudAftermath } from "./hud-state.ts";
import { isAlone, Manner, nameOfArms } from "./kill-feed.tsx";
import { TEAM_CLASSES } from "./team-names.ts";
import { vehicleName } from "./vehicle-names.ts";

/** Who has killed the player, with what and from how far, before they choose how to come back. */
export function DeathCard({ kill, aftermath }: { kill: Kill; aftermath: HudAftermath }): JSX.Element {
  const { killer } = kill;
  const facts = [armsOf(kill), kill.means === KillMeans.headshot && "head shot", distanceOf(aftermath)];
  return (
    <div class={aftermath.isOnKiller ? "death-card on-killer" : "death-card"} role="status">
      {isAlone(kill) ? (
        <h1>{fateOf(kill)}</h1>
      ) : (
        <>
          <p>Killed by</p>
          <h1 class={killer.team === null ? "undead" : TEAM_CLASSES[killer.team]}>{killer.name}</h1>
        </>
      )}
      <p class="arms">
        <Manner kill={kill} />
        {!isAlone(kill) && <span>{facts.filter(Boolean).join(" · ")}</span>}
      </p>
      <p class="skip">
        <kbd>Space</kbd> Skip
      </p>
    </div>
  );
}

/** How the player has died, in words. */
export function fateOf({ killer, means }: Kill): string {
  if (means === KillMeans.crash) {
    return "You crashed";
  }
  if (means === KillMeans.fall) {
    return "You fell too far";
  }
  return killer.isSelf ? "You blew yourself up" : `Killed by ${killer.name}`;
}

function armsOf({ means, weapon, ridden }: Kill): string | null {
  if (means === KillMeans.crush && ridden !== null) {
    return vehicleName(ridden);
  }
  return weapon === null ? null : nameOfArms(weapon);
}

function distanceOf({ metres }: HudAftermath): string | null {
  return metres === null ? null : `${metres} m`;
}
