import { CATALOGUE } from "@rookmarch/client/armoury/catalogue";
import { TRADE_NAMES } from "@rookmarch/client/hud/weapon-names";
import { TRADES } from "@rookmarch/shared/combat/loadouts";
import { MAP_IDS, mapOf } from "@rookmarch/shared/maps/maps";

import { GAME, ICONS, loadoutPath, mapPath, pathOf } from "./addresses.ts";
import { discoveryHead, hiddenHead, iconLinks } from "./discovery/head.ts";
import { type Html, html } from "./html.ts";
import { BATTLE_ARMS, NIGHT_ARMS } from "./night-arms.ts";
import type { Page } from "./page.ts";
import { GUIDE_LINKS } from "./pages/guides.ts";

const PARTS: readonly (readonly [name: string, path: string])[] = [
  ["Weapons", "/weapons/"],
  ["Equipment", "/equipment/"],
  ["Loadouts", "/loadouts/"],
  ["Vehicles", "/vehicles/"],
  ["Maps", "/maps/"],
  ["Night Shift", "/night-shift/"],
  ["Field manual", "/manual/"],
];

/** What a browser paints around the page, by day and on the Night Shift. */
const THEME_COLORS = { day: "#23261c", night: "#0d1221" } as const;

/** The whole document of a page. */
export function documentOf(page: Page): string {
  return documentWith(page, discoveryHead(page));
}

/** The same for one that search engines should pass by. */
export function hiddenDocumentOf(page: Page): string {
  return documentWith(page, hiddenHead());
}

function documentWith({ path, title, description, body, isAtNight = false }: Page, discovery: Html): string {
  return html`<!doctype html>
<html lang="en"${isAtNight ? html` data-sky="night"` : null}>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title}</title>
    <meta name="description" content="${description}" />
    <meta name="theme-color" content="${isAtNight ? THEME_COLORS.night : THEME_COLORS.day}" />
    ${discovery}
    ${iconLinks()}
    <link rel="stylesheet" href="/src/styles/site.css" />
    <script type="module" src="/src/browser/main.ts"></script>
  </head>
  <body>
    <a class="skip" href="#content">Skip to the content</a>
    ${bar(path)}
    <main id="content">${body}</main>
    ${foot()}
  </body>
</html>
`.text;
}

/** Where the bar is too narrow for the links, they are shown while the `details` before them are open. */
function bar(path: string): Html {
  return html`<header class="bar">
      <a class="wordmark" href="/"><img src="${ICONS.svg}" width="28" height="28" alt="" />Rookmarch</a>
      <details>
        <summary aria-label="Menu"><span></span></summary>
      </details>
      <nav aria-label="Main">
        ${PARTS.map(([name, to]) => html`<a href="${to}"${path.startsWith(to) ? html` aria-current="page"` : null}>${name}</a>`)}
      </nav>
      <a class="play" href="${GAME}">Play</a>
    </header>`;
}

/** More links than this stand in two columns. */
const LONG_LIST = 20;

/** The way to every page there is. */
function foot(): Html {
  const list = (
    name: string,
    links: readonly (readonly [name: string, path: string])[],
  ): Html => html`<section${links.length > LONG_LIST ? html` class="long"` : null}>
        <h2>${name}</h2>
        <ul>${links.map(([text, to]) => html`<li><a href="${to}">${text}</a></li>`)}</ul>
      </section>`;
  const { equipment, tanks, aircraft, guns, dead } = CATALOGUE;
  return html`<footer class="foot">
      ${list(
        "Weapons",
        BATTLE_ARMS.map(({ id, name }) => [name, pathOf("weapons", id)] as const),
      )}
      ${list(
        "Only at night",
        NIGHT_ARMS.map(({ id, name }) => [name, pathOf("weapons", id)] as const),
      )}
      ${list(
        "Equipment",
        equipment.map(({ id, name }) => [name, pathOf("equipment", id)] as const),
      )}
      ${list(
        "Tanks and cars",
        tanks.map(({ id, name }) => [name, pathOf("tanks", id)] as const),
      )}
      ${list(
        "Aircraft",
        aircraft.map(({ id, name }) => [name, pathOf("aircraft", id)] as const),
      )}
      ${list(
        "Fixed guns",
        guns.map(({ id, name }) => [name, pathOf("guns", id)] as const),
      )}
      ${list(
        "Maps",
        MAP_IDS.map((id) => [mapOf(id).name, mapPath(id)] as const),
      )}
      ${list(
        "The dead",
        dead.map(({ id, name }) => [name, pathOf("dead", id)] as const),
      )}
      ${list(
        "Loadouts",
        TRADES.map((trade) => [TRADE_NAMES[trade], loadoutPath(trade)] as const),
      )}
      ${list(
        "Guides",
        GUIDE_LINKS.map(({ name, path }) => [name, path] as const),
      )}
      ${list("Rookmarch", [...PARTS, ["Play now", GAME]])}
    </footer>`;
}
