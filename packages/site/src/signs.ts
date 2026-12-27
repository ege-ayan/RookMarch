import { EMBLEMS } from "@rookmarch/client/icons/emblems";
import type { Outline } from "@rookmarch/client/icons/outline";
import type { Team } from "@rookmarch/shared/team";

import { type Html, html } from "./html.ts";
import { classOf, teamName } from "./pieces.ts";

/** The signs that the game draws, in a page. All of them stand beside words that say the same. */

/** In the colour of the text around it. */
export function icon({ x, y, width, height, layers }: Outline): Html {
  return html`<svg class="icon" viewBox="${[x, y, width, height].join(" ")}" aria-hidden="true">${layers.map(
    ({ path, isDim }) => html`<path d="${path}"${isDim ? html` class="dim"` : null} />`,
  )}</svg>`;
}

/** What a side paints on its tanks. */
export function emblem(team: Team): Html {
  return html`<svg class="emblem" viewBox="-10 -10 20 20" aria-hidden="true">${EMBLEMS[team].map(
    ({ path, color }) => html`<path d="${path}" fill="${color}" />`,
  )}</svg>`;
}

/** The name of a side with its symbol, or that something is for everybody. */
export function sideName(team: Team | null): Html {
  return html`<span class="side ${classOf(team)}">${team === null ? null : emblem(team)}${teamName(team)}</span>`;
}
